/**
 * The Solid 1 half of `#effects/solid`: how a control reads a plan on
 * `@lib/effects`. `../v2/solid.ts` is the other half.
 *
 * These return more than `@lib/effects-next`'s do (`ready` on a value,
 * `pending` on an action). The controls use only what both have.
 */

export { useAction, useClientValue, useValue } from '@lib/effects/solid';
