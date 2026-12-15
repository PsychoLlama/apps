/**
 * The Solid 1 half of `#effects/testing`: what the tests need from
 * `@lib/effects`. `../v2/harness.ts` is the other half.
 */

import { pipe } from '@lib/effects';

export { createTestController } from '@lib/effects/testing';

/** A plan of one step that takes time. */
export const planOf = <Value>(step: () => Promise<Value>) => pipe([step]);
