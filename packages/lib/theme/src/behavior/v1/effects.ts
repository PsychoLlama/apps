/**
 * The Solid 1 half of `#effects`: `@lib/effects` and `@lib/state` under
 * the names the behaviors are written in, which are
 * `@lib/effects-next`'s. `../v2/effects.ts` is the other half, and
 * exports the real ones.
 *
 * Only as much of each as the behaviors use.
 */

import { pipe, reactive as reactiveResource } from '@lib/effects';

export { createCell, defineCommand } from '@lib/state';

/** Plans that run in order, each given what the one before produced. */
export { pipe as seq } from '@lib/effects';

/**
 * Work that produces a value from an input. A plan of one step, which
 * is `@lib/effects`'s name for it.
 */
export const task = <Work extends (input: never) => unknown>(work: Work) =>
  // The types come from `Work`, stated outright: inferring them through
  // this wrapper would lose them.
  pipe<readonly [Work]>([work] as never);

/**
 * Mark a value as one that changes on its own, given how to read it.
 * `@lib/effects` marks it along with its teardown, in `withTeardown`,
 * so the accessor passes through.
 */
export const reactive = <Read extends () => unknown>(read: Read): Read => read;

/**
 * Pair a reactive value with its teardown, which runs once nothing
 * holds the value any longer.
 */
export const withTeardown = <Value, Read extends () => Value>(
  // Both, as in `@lib/effects`, so `Value` infers alongside the
  // accessor's own type.
  read: Read & (() => Value),
  teardown: () => void,
) => reactiveResource<Value, Read>(read, teardown);
