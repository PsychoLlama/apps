/**
 * The Solid 2 half of `#effects/testing`, selected by the `solid2`
 * condition: what the tests need from `@lib/effects-next`.
 * `../v1/harness.ts` is the other half.
 */

import { task } from '@lib/effects-next';

export { createTestController } from '@lib/effects-next/testing';

/** A plan of one step that takes time. */
export const planOf = <Value>(step: () => Promise<Value>) => task(step);
