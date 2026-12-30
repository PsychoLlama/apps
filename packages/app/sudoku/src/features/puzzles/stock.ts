import { seq, task, withTeardown, type ValueOf } from '@lib/effects';
import { createLogger, toError } from '@lib/observability';
import { createSeed, DIFFICULTIES, type Difficulty } from '../engine';
import { countStock, stockPuzzle } from '../saves/games-db';
import { $generator } from './generator';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/** How many puzzles to keep ready at each difficulty. */
const TARGET = 3;

const HARDEST_FIRST = DIFFICULTIES.toReversed();

/**
 * What to make next: whichever difficulty has the least. Ties go to the
 * hardest, which is the slowest to make on the spot.
 */
const pickNext = (
  stock: ReadonlyMap<Difficulty, number>,
): Difficulty | undefined => {
  const countOf = (difficulty: Difficulty) => stock.get(difficulty) ?? 0;
  const fewest = Math.min(...HARDEST_FIRST.map(countOf));

  return fewest < TARGET
    ? HARDEST_FIRST.find((difficulty) => countOf(difficulty) === fewest)
    : undefined;
};

/**
 * Keeps puzzles ready to play, so a new game doesn't wait for one. Fills
 * up when first held, and again whenever `restock` is called. Client-only.
 */
export const $stock = seq([
  $generator,
  task((generate: ValueOf<typeof $generator>) => {
    let running = false;
    let released = false;

    // Counts again before each puzzle, which notices ones taken in the
    // meantime. Asks for one at a time, so that a player who needs a
    // puzzle now waits behind one at most.
    const fill = async () => {
      while (!released) {
        const difficulty = pickNext(await countStock());
        if (!difficulty) return;

        await stockPuzzle(await generate({ difficulty, seed: createSeed() }));
      }
    };

    const restock = async (): Promise<void> => {
      if (running) return;
      running = true;

      try {
        await fill();
      } catch (error) {
        // Letting go of the plan cuts off whatever was being made.
        if (!released) {
          logger.error('Failed to stock puzzles.', { error: toError(error) });
        }
      } finally {
        running = false;
      }
    };

    void restock();

    return withTeardown({ restock }, () => {
      released = true;
    });
  }),
]);
