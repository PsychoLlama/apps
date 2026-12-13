import type { Accessor } from 'solid-js';
import type { Plan } from '../plan';
import { createPlanMemo } from './plan-memo';

/**
 * Read a `sync` plan from a component. The value is there on the first
 * read, in the prerender and the browser alike, so there is nothing to
 * wait for and no placeholder.
 *
 * The component holds the plan for as long as it is mounted, whether or
 * not it reads the value. A plan that failed reaches the nearest error
 * boundary when the value is read, and not before. A teardown that
 * fails once the component has released it always does.
 */
export const useValue = <Value>(
  plan: Plan<void, Value, 'sync'>,
): Accessor<Value> => createPlanMemo(plan);
