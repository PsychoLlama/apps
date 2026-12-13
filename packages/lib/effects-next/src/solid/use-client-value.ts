import { createMemo, onCleanup, useContext, type Accessor } from 'solid-js';
import type { Plan } from '../plan';
import { hold, letGo } from './controller';
import { ErrorBoundaryContext } from './error-boundary';
import { ControllerContext } from './root';

/**
 * Read a plan that is produced only on the client: one that waits, or
 * one that needs something a prerender does not have.
 *
 * The accessor reads `initial` until the value is in, and the value
 * replaces it in place. Nothing suspends. Pick an `initial` the
 * component can tell from a value. Left out, it is `undefined`.
 *
 * The prerender never requests the plan, and hydration shows `initial`
 * too, so the two agree. The plan is requested once hydration is over.
 *
 * The component holds the plan from then for as long as it is mounted.
 * Reading a plan that failed throws, which takes the failure to the
 * nearest error boundary.
 */
export const useClientValue = <Value, Initial = undefined>(
  plan: Plan<void, Value>,
  initial?: Initial,
): Accessor<Value | Initial> => {
  const controller = useContext(ControllerContext);
  const errorBoundary = useContext(ErrorBoundaryContext);

  // Both options are Solid's. `ssrSource: 'client'` keeps the compute
  // off the server and puts it off until hydration is over. With
  // `loadingValue`, the memo reads that value until its first answer
  // lands, and no boundary is involved.
  return createMemo<Value | Initial>(
    () => {
      const node = hold(controller, plan);
      onCleanup(() => letGo(controller, node, errorBoundary));

      const { outcome } = node;
      switch (outcome.status) {
        case 'ready':
          return outcome.value;
        case 'pending':
          return outcome.promise;
        case 'failed':
          throw outcome.error;
      }
    },
    { ssrSource: 'client', loadingValue: initial as Initial },
  );
};
