import type { Accessor } from 'solid-js';
import type { Plan } from '../plan';
import type { Unwrapped } from '../reactive';
import { createPlanMemo } from './plan-memo';

/**
 * Read a plan that is produced only on the client: one that waits, or
 * one that needs something a prerender does not have.
 *
 * The accessor reads `initial` until the value is in, and the value
 * replaces it in place. Nothing suspends. Pick an `initial` the
 * component can tell from a value. Left out, it is `undefined`.
 *
 * A plan that produces a `reactive` value reads as the value itself,
 * and the read follows its changes.
 *
 * The prerender never requests the plan, and hydration shows `initial`
 * too, so the two agree. The plan is requested once hydration is over.
 *
 * The component holds the plan from then for as long as it is mounted.
 * A plan that failed reaches the nearest error boundary when the value
 * is read, and not before.
 */
export const useClientValue = <Value, Initial = undefined>(
  plan: Plan<void, Value>,
  initial?: Initial,
): Accessor<Unwrapped<Value | Initial>> =>
  // Both options are Solid's. `ssrSource: 'client'` keeps the compute
  // off the server and puts it off until hydration is over. With
  // `loadingValue`, the memo reads that value until its first answer
  // lands, and no boundary is involved.
  createPlanMemo<Value, Value | Initial>(plan, {
    ssrSource: 'client',
    loadingValue: initial as Initial,
  });
