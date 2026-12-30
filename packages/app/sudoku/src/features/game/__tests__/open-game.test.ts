import { flush } from 'solid-js';
import { task } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import { generatePuzzle, type Puzzle, type PuzzleRecipe } from '../../engine';
import { $game } from '../game';
import { $generator, $openGame } from '../open-game';

/** A generator that finishes each puzzle when the test says so. */
const createGenerator = () => {
  const pending = new Map<string, () => void>();
  const $standIn = task(
    () => (recipe: PuzzleRecipe) =>
      new Promise<Puzzle>((resolve) => {
        pending.set(recipe.difficulty, () => resolve(generatePuzzle(recipe)));
      }),
  );

  return { $standIn, finish: (name: string) => pending.get(name)?.() };
};

describe('$openGame', () => {
  it('starts a puzzle of the difficulty asked for', async () => {
    await using effects = createTestController();
    const game = effects.use($game);

    await effects.use($openGame)('beginner');
    flush();

    expect(game.puzzle?.difficulty).toBe('beginner');
    expect(game.squares).toHaveLength(81);
  });

  it('starts a different puzzle every time', async () => {
    await using effects = createTestController();
    const game = effects.use($game);
    const openGame = effects.use($openGame);

    await openGame('beginner');
    flush();
    const first = game.puzzle?.id;

    await openGame('beginner');
    flush();
    expect(game.puzzle?.id).not.toBe(first);
  });

  it('drops a puzzle that finishes after a newer request', async () => {
    const { $standIn, finish } = createGenerator();
    await using effects = createTestController();
    effects.replace($generator, $standIn);
    const game = effects.use($game);
    const openGame = effects.use($openGame);

    const slow = openGame('easy');
    const quick = openGame('beginner');
    finish('beginner');
    await quick;
    finish('easy');
    await slow;
    flush();

    expect(game.puzzle?.difficulty).toBe('beginner');
  });
});
