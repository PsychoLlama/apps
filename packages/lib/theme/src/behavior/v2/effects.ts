/**
 * The Solid 2 half of `#effects`, selected by the `solid2` condition:
 * what the behaviors are written in, from `@lib/effects-next` and
 * `@lib/state-next`. `../v1/effects.ts` stands in for these names.
 */

export { reactive, seq, task, withTeardown } from '@lib/effects-next';
export { createCell, defineCommand } from '@lib/state-next';
