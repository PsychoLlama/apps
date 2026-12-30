import { gather, seq, task, type ValueOf } from '@lib/effects';
import { createLogger, toError } from '@lib/observability';
import {
  createSeed,
  generatePuzzle,
  type Difficulty,
  type Puzzle,
  type PuzzleRecipe,
} from '../engine';
import { findUnfinished, startGame } from '../saves/games-db';
import { $clock, type Clock } from './clock';
import { $gameOpened, squaresOf } from './game';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/** Resolves once the browser has drawn what's on the page. */
const nextPaint = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      setTimeout(resolve);
    });
  });

/**
 * Generates puzzles. Asynchronous so it can move to a worker, which it
 * should: for now a hard puzzle holds up the page while it's made, so
 * this lets the page draw first.
 */
export const $generator = task(
  () =>
    async (recipe: PuzzleRecipe): Promise<Puzzle> => {
      await nextPaint();
      return generatePuzzle(recipe);
    },
);

// Trouble reading a save shouldn't keep anyone from a new game.
const loadGame = async (difficulty: Difficulty) => {
  try {
    return await findUnfinished(difficulty);
  } catch (error) {
    logger.error('Failed to load the saved game.', { error: toError(error) });
    return undefined;
  }
};

/** Record a new game. If that fails, it can be played but not saved. */
const createGame = async (puzzle: Puzzle) => {
  const progress = {
    squares: squaresOf(puzzle),
    moves: [],
    hints: [],
    elapsed: 0,
  };

  try {
    return await startGame(puzzle, progress);
  } catch (error) {
    logger.error('Failed to record a new game.', { error: toError(error) });
    return { ...progress, id: undefined, puzzle };
  }
};

type OpenGameDeps = readonly [
  ValueOf<typeof $generator>,
  Clock,
  ValueOf<typeof $gameOpened>,
];

/**
 * Picks up the unfinished game at a difficulty, or starts one. If another
 * is asked for in the meantime, only the last one opens.
 */
export const $openGame = seq([
  gather([$generator, $clock, $gameOpened]),
  task(([generate, clock, gameOpened]: OpenGameDeps) => {
    let latest = 0;

    return async (difficulty: Difficulty) => {
      latest += 1;
      const request = latest;
      const outdated = () => request !== latest;

      let game: Awaited<ReturnType<typeof createGame>> | undefined =
        await loadGame(difficulty);
      if (outdated()) return;

      if (!game) {
        const puzzle = await generate({ difficulty, seed: createSeed() });
        if (outdated()) return;
        game = await createGame(puzzle);
        if (outdated()) return;
      }

      clock.restart(game.elapsed);
      gameOpened(game);
    };
  }),
]);
