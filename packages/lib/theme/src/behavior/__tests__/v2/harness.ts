/**
 * The Solid 2 half of `#effects/testing`, selected by the `solid2`
 * condition: what the tests need from Solid 2 and `@lib/effects-next`.
 * `../v1/harness.ts` is the other half.
 */

export { createTestController } from '@lib/effects-next/testing';
export type { TestController } from '@lib/effects-next/testing';

/** Apply the writes made so far, which Solid 2 otherwise holds. */
export { flush } from 'solid-js';
