import { onFlush, type Owner } from 'solid-js';
import { isServer } from '@solidjs/web';
import type { TeardownError } from '../errors';
import { createGraph, type Graph } from '../graph';
import type { Plan } from '../plan';
import { release as releaseNode } from '../release';
import { request as requestNode, type Node } from '../request';
import { throwInto } from './error-boundary';
import { outsideReactivity } from './outside';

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

  /**
   * Teardowns still running after a component released its hold. Each
   * leaves once it is over and its failures have been delivered.
   */
  readonly teardowns: Set<Promise<void>>;
}

/** A controller on a fresh graph. */
export const createComponentController = (): ComponentController => ({
  graph: createGraph(),
  unclaimed: [],
  teardowns: new Set(),
});

/** Request a complete plan for a component, and hold it. */
export const request = <Value>(
  controller: ComponentController,
  plan: Plan<void, Value>,
): Node<Value> =>
  outsideReactivity(() => requestNode(controller.graph, plan, undefined));

/**
 * Throw whatever teardowns failed into an error boundary, as one error.
 * They are left with the controller when none is mounted to take them.
 */
const deliver = (
  controller: ComponentController,
  errorHierarchy: readonly Owner[],
  failures: readonly TeardownError[],
): void => {
  const [first] = failures;
  if (!first) return;

  const error =
    failures.length > 1
      ? new AggregateError(failures, 'Several teardowns failed.')
      : first;

  if (!throwInto(errorHierarchy, error)) controller.unclaimed.push(...failures);
};

/**
 * Release a component's hold on a node. A teardown that fails is thrown
 * into the nearest error boundary of `errorHierarchy`, the component's,
 * that is still mounted.
 *
 * When one view replaces another, Solid creates the new one before it
 * cleans up the old. A node both of them use is therefore held
 * throughout, and is handed on without being torn down.
 */
export const release = (
  controller: ComponentController,
  node: Node,
  errorHierarchy: readonly Owner[],
): void => {
  const failures: TeardownError[] = [];
  const settle = (): void => deliver(controller, errorHierarchy, failures);
  const ending = releaseNode(controller.graph, node, failures);

  if (ending) {
    const teardown = ending.then(settle).finally(() => {
      controller.teardowns.delete(teardown);
    });
    controller.teardowns.add(teardown);
  } else if (failures.length === 0) return;
  // A prerender is released when it is over. Nothing is left mounted.
  else if (isServer) controller.unclaimed.push(...failures);
  // A teardown that failed at once did so while Solid was still
  // disposing the component. Which error boundaries survive is only known once
  // that is over, so the failure is delivered after the flush.
  else onFlush(settle);
};
