/**
 * The Solid 2 half of `#effects/testing`, selected by the `solid2`
 * condition: what the tests need from Solid 2 and `@lib/effects-next`.
 * `../v1/harness.ts` is the other half.
 */

import { reactive, withTeardown } from '@lib/effects-next';

export { createTestController } from '@lib/effects-next/testing';

/** Apply the writes made so far, which Solid 2 otherwise holds. */
export { flush } from 'solid-js';

/** A value that changes on its own, with what to run once it is let go. */
export const live = <Value>(read: () => Value, stop: () => void) =>
  withTeardown(reactive(read), stop);
