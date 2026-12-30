import { seq, task, type ValueOf } from '@lib/effects';
import { createLogger, toError } from '@lib/observability';
import { defineCell, defineCommand } from '@lib/state';
import { DIFFICULTIES, type Difficulty } from '../engine';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/** What's picked before anyone has picked. */
export const DEFAULT_DIFFICULTY: Difficulty = 'easy';

const STORAGE_KEY = 'sudoku-difficulty';

// Storage can refuse access, which only costs the player a tap.
const readStored = (): Difficulty | undefined => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return DIFFICULTIES.find((known) => known === stored);
  } catch (error) {
    logger.error('Failed to read the last difficulty.', {
      error: toError(error),
    });
    return undefined;
  }
};

/** The difficulty picked, starting from the last visit's. Client-only. */
export const $difficulty = defineCell<Difficulty>(
  () => readStored() ?? DEFAULT_DIFFICULTY,
);

/** The player picked how hard the next puzzle should be. */
const $difficultyPicked = defineCommand(
  [$difficulty],
  ([, write]) =>
    (difficulty: Difficulty) => {
      write(difficulty);
    },
);

/** Pick a difficulty, and remember it for the next visit. */
export const $pickDifficulty = seq([
  $difficultyPicked,
  task((difficultyPicked: ValueOf<typeof $difficultyPicked>) => {
    return (difficulty: Difficulty): void => {
      difficultyPicked(difficulty);

      try {
        localStorage.setItem(STORAGE_KEY, difficulty);
      } catch (error) {
        logger.error('Failed to remember the difficulty.', {
          error: toError(error),
        });
      }
    };
  }),
]);
