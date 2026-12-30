import { task, withTeardown } from '@lib/effects';

/** Measures how long a game has been played. */
export interface Clock {
  /** Milliseconds played so far. */
  read: () => number;

  /** Start counting again, from a game's time so far. */
  restart: (elapsed: number) => void;
}

/**
 * Times the game while the page is visible, and pauses while it's not.
 * Client-only.
 */
export const $clock = task(() => {
  let counted = 0;
  let resumedAt: number | undefined;

  const resume = () => {
    resumedAt = document.hidden ? undefined : performance.now();
  };

  const read = () =>
    counted + (resumedAt === undefined ? 0 : performance.now() - resumedAt);

  const onVisibilityChange = () => {
    counted = read();
    resume();
  };

  const clock: Clock = {
    read,
    restart: (elapsed) => {
      counted = elapsed;
      resume();
    },
  };

  resume();
  document.addEventListener('visibilitychange', onVisibilityChange);

  return withTeardown(clock, () =>
    document.removeEventListener('visibilitychange', onVisibilityChange),
  );
});
