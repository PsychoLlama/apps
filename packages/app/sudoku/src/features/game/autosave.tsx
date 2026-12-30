import {
  createEffect,
  deep,
  snapshot,
  untrack,
  type Component,
} from 'solid-js';
import { gather, seq, task, withTeardown, type ValueOf } from '@lib/effects';
import { useClientValue, useValue } from '@lib/effects/solid';
import { createLogger, toError } from '@lib/observability';
import { saveProgress } from '../saves/games-db';
import { $clock, type Clock } from './clock';
import { $game, isSolved, type GameState } from './game';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * How often to save while nothing happens, in milliseconds. A page that's
 * closed doesn't live long enough to save, so this is the most time
 * played that can be lost.
 */
const SAVE_INTERVAL = 10_000;

/**
 * Saves the game being played. Does so on its own now and then, and when
 * the page is hidden or left, to keep the time played. Never rejects, since a game can still
 * be played when storage is full or blocked.
 */
export const $autosave = seq([
  gather([$game, $clock]),
  task(([game, clock]: readonly [ValueOf<typeof $game>, Clock]) => {
    const save = async (): Promise<void> => {
      // Plain data, which is all the database takes. Untracked, since an
      // effect may be what's saving.
      const state = untrack(() => snapshot<unknown>(game)) as GameState;
      const { id, squares, moves, hints } = state;

      // Nothing has started, or it couldn't be recorded when it did.
      if (id === undefined) return;

      try {
        await saveProgress(
          id,
          { squares, moves, hints, elapsed: clock.read() },
          isSolved(state),
        );
      } catch (error) {
        logger.error('Failed to save the game.', { error: toError(error) });
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) void save();
    };

    // The clock is stopped while the page is hidden.
    const timer = setInterval(() => {
      if (!document.hidden) void save();
    }, SAVE_INTERVAL);

    document.addEventListener('visibilitychange', onVisibilityChange);

    return withTeardown({ save }, () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      void save();
    });
  }),
]);

/** Saves the game after every change while mounted. Renders nothing. */
export const Autosave: Component = () => {
  const game = useValue($game);
  const autosave = useClientValue($autosave);

  createEffect(
    () => ({ autosave: autosave(), game: deep(game()) }),
    ({ autosave: saver }) => {
      void saver?.save();
    },
  );

  return null;
};
