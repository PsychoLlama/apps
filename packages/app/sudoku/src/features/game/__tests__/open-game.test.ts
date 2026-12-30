import { flush } from 'solid-js';
import { task } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import { generatePuzzle, type Puzzle, type PuzzleRecipe } from '../../engine';
import { $generator } from '../../puzzles/generator';
import { $stock } from '../../puzzles/stock';
import {
  openGame as openSavedGame,
  startGame,
  type SavedGame,
} from '../../saves/games-db';
import { freshProgress } from '../../saves/progress';
import { $clock } from '../clock';
import { $game } from '../game';
import { $openGame } from '../open-game';
import { freshGame } from './fixtures';

vi.mock('../../saves/games-db');

const PUZZLE = generatePuzzle({ difficulty: 'beginner', seed: 'saved' });

const SAVED: SavedGame = {
  ...freshGame(PUZZLE),
  id: 7,
  status: 'playing',
  hints: [{ kind: 'single', elapsed: 30_000 }],
  elapsed: 60_000,
  startedAt: 1,
  updatedAt: 2,
};

/** A generator that finishes each puzzle when the test says so. */
const createGenerator = () => {
  const pending = new Map<string, () => void>();
  const $standIn = task(
    () => (recipe: PuzzleRecipe) =>
      new Promise<Puzzle>((resolve) => {
        pending.set(recipe.difficulty, () => resolve(generatePuzzle(recipe)));
      }),
  );

  return {
    $standIn,
    finish: async (name: string) => {
      await vi.waitFor(() => expect(pending.has(name)).toBe(true));
      pending.get(name)?.();
    },
  };
};

const restock = vi.fn(async () => {});

/** A controller with no worker behind it. */
const createEffects = (
  $standIn: typeof $generator = task(
    () => async (recipe: PuzzleRecipe) => generatePuzzle(recipe),
  ),
) => {
  const effects = createTestController();
  effects.replace($generator, $standIn);
  effects.replace(
    $stock,
    task(() => ({ restock })),
  );
  return effects;
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(startGame).mockImplementation(async (puzzle) => ({
    ...freshProgress(puzzle),
    id: 1,
    status: 'playing',
    puzzle,
    startedAt: 0,
    updatedAt: 0,
  }));
});

describe('$openGame', () => {
  it('starts a game when there is nothing to pick up', async () => {
    await using effects = createEffects();
    const game = effects.use($game);

    await effects.use($openGame)('beginner');
    flush();

    expect(game.id).toBe(1);
    expect(game.puzzle?.difficulty).toBe('beginner');
    expect(game.squares).toHaveLength(81);
  });

  it('picks up the unfinished game, time played included', async () => {
    vi.mocked(openSavedGame).mockResolvedValue(SAVED);
    await using effects = createEffects();
    const game = effects.use($game);
    const clock = effects.use($clock);

    await effects.use($openGame)('beginner');
    flush();

    expect(startGame).not.toHaveBeenCalled();
    expect(game).toMatchObject({ id: 7, hints: SAVED.hints });
    expect(restock).toHaveBeenCalledOnce();
    expect(clock.read()).toBeGreaterThanOrEqual(60_000);
  });

  it('plays without saving when storage fails', async () => {
    vi.mocked(openSavedGame).mockRejectedValue(new Error('blocked'));
    vi.mocked(startGame).mockRejectedValue(new Error('blocked'));
    await using effects = createEffects();
    const game = effects.use($game);

    await effects.use($openGame)('beginner');
    flush();

    expect(game.id).toBe(undefined);
    expect(game.squares).toHaveLength(81);
  });

  it('drops a puzzle that finishes after a newer request', async () => {
    const { $standIn, finish } = createGenerator();
    await using effects = createEffects($standIn);
    const game = effects.use($game);
    const openGame = effects.use($openGame);

    // Let the first get as far as generating.
    const slow = openGame('easy');
    await vi.waitFor(() => expect(openSavedGame).toHaveBeenCalled());
    await Promise.resolve();
    const quick = openGame('beginner');
    await finish('beginner');
    await quick;
    await finish('easy');
    await slow;
    flush();

    expect(startGame).toHaveBeenCalledOnce();
    expect(game.puzzle?.difficulty).toBe('beginner');
  });
});
