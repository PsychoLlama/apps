import { seq, task, withTeardown, type ValueOf } from '@lib/effects';
import { defineCell, defineCommand } from '@lib/state';

/** Measures how long a game has been played. */
export interface Clock {
  /** Milliseconds played so far. */
  read: () => number;

  /** Start counting again, from a game's time so far. */
  restart: (elapsed: number) => void;

  /** Stop counting until the next restart. */
  stop: () => void;
}

/** Whole seconds played so far, for display. Moves while `$clock` is held. */
export const $secondsPlayed = defineCell(() => 0);

/** The clock got to another second, or was set to a different time. */
const $clockTicked = defineCommand(
  [$secondsPlayed],
  ([, write]) =>
    (seconds: number) => {
      write(seconds);
    },
);

/**
 * Times the game while the page is visible, and pauses while it's not.
 * Client-only.
 */
export const $clock = seq([
  $clockTicked,
  task((ticked: ValueOf<typeof $clockTicked>) => {
    let counted = 0;
    let stopped = false;

    /** When it last started counting. `undefined` while it isn't. */
    let resumedAt: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const read = () =>
      counted + (resumedAt === undefined ? 0 : performance.now() - resumedAt);

    /** Show the time, and again each time a second is up. */
    const tick = () => {
      clearTimeout(timer);
      const elapsed = read();
      ticked(Math.floor(elapsed / 1000));
      if (resumedAt !== undefined) {
        timer = setTimeout(tick, 1000 - (elapsed % 1000));
      }
    };

    /** Count on from a time, if there's anyone to see it. */
    const countFrom = (elapsed: number) => {
      counted = elapsed;
      resumedAt = stopped || document.hidden ? undefined : performance.now();
      tick();
    };

    const onVisibilityChange = () => countFrom(read());

    const clock: Clock = {
      read,
      restart: (elapsed) => {
        stopped = false;
        countFrom(elapsed);
      },
      stop: () => {
        stopped = true;
        countFrom(read());
      },
    };

    countFrom(0);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return withTeardown(clock, () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    });
  }),
]);
