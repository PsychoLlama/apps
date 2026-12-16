import type { Accessor } from 'solid-js';
import type { Plan } from '../plan';
import type { Unwrapped } from '../reactive';
import { createPlanMemo } from './plan-memo';

/**
 * Read a `sync` plan from a component. The value is there on the first
 * read, in the prerender and the browser alike, so there is nothing to
 * wait for and no placeholder.
 *
 * A plan that produces a `reactive` value reads as the value itself,
 * and the read follows its changes.
 *
 * The component holds the plan for as long as it is mounted, whether or
 * not it reads the value. A plan that failed reaches the nearest error
 * boundary when the value is read, and not before. A teardown that
 * fails once the component has released it always does.
 */
export const useValue = <Value>(
  plan: Plan<void, Value, 'sync'>,
): Accessor<Unwrapped<Value>> => createPlanMemo(plan);
