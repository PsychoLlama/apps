/**
 * The Solid 1 half of `#effects`: `@lib/effects` and `@lib/state` under
 * the names the plans here are written in, which are
 * `@lib/effects-next`'s. `../v2/effects.ts` is the other half, and
 * exports the real ones.
 *
 * Only as much of each as the plans use.
 */

import { pipe } from '@lib/effects';

export { reactive } from '@lib/effects';
export { defineCell, defineCommand } from '@lib/state';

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
