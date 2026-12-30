import { seq, task, type ValueOf } from '@lib/effects';
import { createLogger, toError } from '@lib/observability';
import { defineCell, defineCommand } from '@lib/state';
import type { Difficulty } from '../engine';
import {
  deleteUnfinished,
  findUnfinished,
  readUnfinishedDifficulties,
} from '../saves/games-db';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * The difficulties with a game to go back to, as of when this is first
 * held. Games only change on another page. Client-only.
 */
export const $unfinished = task(async (): Promise<ReadonlySet<Difficulty>> => {
  try {
    return await readUnfinishedDifficulties();
  } catch (error) {
    logger.error('Failed to look for saved games.', { error: toError(error) });
    return new Set();
  }
});

/** Whether the "replace your game?" question is showing. */
export const $replaceAsked = defineCell(() => false);

/** Replacing a game was asked about, or the question was put away. */
export const $replaceAskedChanged = defineCommand(
  [$replaceAsked],
  ([, write]) =>
    (asked: boolean) => {
      write(asked);
    },
);

/**
 * Clear the way for a new game, then call `start`. The game page starts
 * one when it finds nothing unfinished.
 */
export const $replaceGame = task(
  () =>
    async (difficulty: Difficulty, start: () => void): Promise<void> => {
      try {
        await deleteUnfinished(difficulty);
      } catch (error) {
        logger.error('Failed to delete a game.', { error: toError(error) });
      }

      start();
    },
);

/**
 * A new game was asked for. Asks about one with moves in it before
 * replacing it. Looks for itself, since a quick tap can beat
 * {@link $unfinished}.
 */
export const $newGame = seq([
  $replaceAskedChanged,
  task((askToReplace: ValueOf<typeof $replaceAskedChanged>) => {
    return async (
      difficulty: Difficulty,
      replace: () => void,
    ): Promise<void> => {
      try {
        const game = await findUnfinished(difficulty);
        if (game && game.moves.length > 0) {
          askToReplace(true);
          return;
        }
      } catch (error) {
        logger.error('Failed to look for a saved game.', {
          error: toError(error),
        });
      }

      replace();
    };
  }),
]);
