/**
 * The Solid 1 half of `#effects/testing`: what the tests need from
 * Solid 1 and `@lib/effects`. `../v2/harness.ts` is the other half.
 */

import { reactive } from '@lib/effects';

export { createTestController } from '@lib/effects/testing';

/**
 * Apply the writes made so far. Solid 1 applies each as it is made, so
 * there is nothing to do.
 */
export const flush = (): void => {};

/** A value that changes on its own, with what to run once it is let go. */
export const live = <Value>(read: () => Value, stop: () => void) =>
  reactive(read, stop);
