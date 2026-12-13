import type { TeardownError } from '../errors';
import { createGraph, type Graph } from '../graph';
import type { Plan } from '../plan';
import { release } from '../release';
import { request, type Node } from '../request';

/**
 * How components reach a graph. One for each root: an application in the
 * browser has one, and each prerender has one of its own.
 */
export interface ComponentController {
  /** The graph every component under the root shares. */
  readonly graph: Graph;
}

/** A controller on a fresh graph. */
export const createComponentController = (): ComponentController => ({
  graph: createGraph(),
});

/**
 * Hand a failure nothing is left to receive to the platform's channel
 * for uncaught errors, where `window.onerror` and error monitors already
 * listen. Solid reports its own uncaught errors the same way.
 *
 * Where the platform has no such channel, as in a prerender, the failure
 * is thrown from a task of its own, which fails the process.
 */
const reportUncaught = (failure: TeardownError): void => {
  if (typeof reportError === 'function') reportError(failure);
  else
    queueMicrotask(() => {
      throw failure;
    });
};

/** Request a complete plan for a component, and hold it. */
export const hold = <Value>(
  controller: ComponentController,
  plan: Plan<void, Value>,
): Node<Value> => request(controller.graph, plan, undefined);

/**
 * Give up a component's hold on a node. A teardown that fails is
 * reported as an uncaught error: the component is gone by then, so no
 * error boundary is left to show it.
 *
 * When one view replaces another, Solid creates the new one before it
 * cleans up the old. A node both of them use is therefore held
 * throughout, and is handed on without being torn down.
 */
export const letGo = (controller: ComponentController, node: Node): void => {
  const failures: TeardownError[] = [];
  const report = (): void => failures.forEach(reportUncaught);
  const ending = release(controller.graph, node, failures);

  if (ending) void ending.then(report);
  else report();
};
