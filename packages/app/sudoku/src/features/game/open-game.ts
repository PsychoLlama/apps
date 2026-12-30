import { gather, seq, task, type ValueOf } from '@lib/effects';
import {
  createSeed,
  generatePuzzle,
  type Difficulty,
  type Puzzle,
  type PuzzleRecipe,
} from '../engine';
import { $gameStarted } from './game';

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

type OpenGameDeps = readonly [
  ValueOf<typeof $generator>,
  ValueOf<typeof $gameStarted>,
];

/**
 * Starts a new game at a difficulty. If another is asked for before the
 * puzzle is ready, only the last one starts.
 */
export const $openGame = seq([
  gather([$generator, $gameStarted]),
  task(([generate, gameStarted]: OpenGameDeps) => {
    let latest = 0;

    return async (difficulty: Difficulty) => {
      latest += 1;
      const request = latest;

      const puzzle = await generate({ difficulty, seed: createSeed() });
      if (request === latest) gameStarted(puzzle);
    };
  }),
]);
