import { onFlush } from 'solid-js';
import { isServer } from '@solidjs/web';
import type { TeardownError } from '../errors';
import { createGraph, type Graph } from '../graph';
import type { Plan } from '../plan';
import { release } from '../release';
import { request, type Node } from '../request';
import { throwInto, type ErrorBoundaryHandle } from './error-boundary';

/**
 * How components reach a graph. One for each root: an application in the
 * browser has one, and each prerender has one of its own.
 */
export interface ComponentController {
  /** The graph every component under the root shares. */
  readonly graph: Graph;

  /**
   * Teardowns that failed with no error boundary left to throw into, because
   * the whole root had gone. Kept for whoever made the controller.
   */
  readonly unclaimed: TeardownError[];
}

/** A controller on a fresh graph. */
export const createComponentController = (): ComponentController => ({
  graph: createGraph(),
  unclaimed: [],
});

/** Request a complete plan for a component, and hold it. */
export const hold = <Value>(
  controller: ComponentController,
  plan: Plan<void, Value>,
): Node<Value> => request(controller.graph, plan, undefined);

/**
 * Throw whatever teardowns failed into an error boundary, as one error.
 * They are left with the controller when none is mounted to take them.
 */
const deliver = (
  controller: ComponentController,
  errorBoundary: ErrorBoundaryHandle | null,
  failures: readonly TeardownError[],
): void => {
  const [first] = failures;
  if (!first) return;

  const error =
    failures.length > 1
      ? new AggregateError(failures, 'Several teardowns failed.')
      : first;

  if (!throwInto(errorBoundary, error)) controller.unclaimed.push(...failures);
};

/**
 * Give up a component's hold on a node. A teardown that fails is thrown
 * into `errorBoundary`, the one that was nearest the component, or the
 * nearest still mounted above it.
 *
 * When one view replaces another, Solid creates the new one before it
 * cleans up the old. A node both of them use is therefore held
 * throughout, and is handed on without being torn down.
 */
export const letGo = (
  controller: ComponentController,
  node: Node,
  errorBoundary: ErrorBoundaryHandle | null,
): void => {
  const failures: TeardownError[] = [];
  const settle = (): void => deliver(controller, errorBoundary, failures);
  const ending = release(controller.graph, node, failures);

  if (ending) void ending.then(settle);
  else if (failures.length === 0) return;
  // A prerender is released when it is over. Nothing is left mounted.
  else if (isServer) controller.unclaimed.push(...failures);
  // A teardown that failed at once did so while Solid was still
  // disposing the component. Which error boundaries survive is only known once
  // that is over, so the failure is delivered after the flush.
  else onFlush(settle);
};
