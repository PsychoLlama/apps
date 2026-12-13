import { createMemo, onCleanup, useContext, type Accessor } from 'solid-js';
import type { Plan } from '../plan';
import { ErrorBoundaryContext } from './error-boundary';
import { hold, letGo } from './controller';
import { ControllerContext } from './root';

/**
 * Read a `sync` plan from a component. The value is there on the first
 * read, in the prerender and the browser alike, so there is nothing to
 * wait for and no placeholder.
 *
 * The component holds the plan for as long as it is mounted, whether or
 * not it reads the value. Reading a plan that failed throws, which takes
 * the failure to the nearest error boundary. So does a teardown that
 * fails once the component has let go.
 */
export const useValue = <Value>(
  plan: Plan<void, Value, 'sync'>,
): Accessor<Value> => {
  const controller = useContext(ControllerContext);
  const errorBoundary = useContext(ErrorBoundaryContext);

  // The hold belongs to the memo: taken when it computes, given up when
  // it is disposed. What it returns is Solid's to deliver, so a failure
  // reaches whoever reads it and a promise is waited for.
  return createMemo(() => {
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
  });
};
