import type { Graph } from '../graph';
import { ready, type Ready } from '../outcome';
import type { Typed } from '../plan';

/**
 * A value known ahead of time. It has no identity of its own: two
 * constants of the same value are the same thing.
 */
export interface Constant<Value> extends Typed<unknown, Value, 'sync'> {
  readonly kind: 'constant';

  /** The value itself. */
  readonly value: Value;
}

/** Describe a value known ahead of time, usually to feed a task. */
export const constant = <Value>(value: Value): Constant<Value> => ({
  kind: 'constant',
  value,
});

/** A constant's place in a graph. Nothing is produced or torn down. */
export interface ConstantNode<Value = unknown> {
  readonly kind: 'constant';

  /** The constant's value. Always there. */
  readonly outcome: Ready<Value>;

  /** How many requests have not been released yet. */
  holds: number;
}

/** Live constant nodes, by value, compared by identity. */
export type ConstantCache = Map<unknown, ConstantNode>;

/** Reach the node for a constant's value, and hold it. */
export const requestConstant = <Value>(
  graph: Graph,
  plan: Constant<Value>,
): ConstantNode<Value> => {
  const existing = graph.constants.get(plan.value);
  if (existing) {
    existing.holds++;
    return existing as ConstantNode<Value>;
  }

  const node: ConstantNode<Value> = {
    kind: 'constant',
    outcome: ready(plan.value),
    holds: 1,
  };

  graph.constants.set(plan.value, node);
  return node;
};

/** Give up one hold. The last one drops the node from the graph. */
export const releaseConstant = (
  graph: Graph,
  node: ConstantNode,
): undefined => {
  node.holds--;
  if (node.holds === 0) graph.constants.delete(node.outcome.value);
};
