/**
 * The Solid 2 half of `#effects`, selected by the `solid2` condition:
 * the names the plans here are written in. `../v1/effects.ts` is the
 * other half, and stands in for them on `@lib/effects` and `@lib/state`.
 */

export { reactive, seq, task } from '@lib/effects-next';
export { defineCell, defineCommand } from '@lib/state-next';
