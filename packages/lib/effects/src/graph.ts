import type { ConstantCache } from './nodes/constant';
import { createGatherCache, type GatherCache } from './nodes/gather';
import type { SequenceCache } from './nodes/sequence';
import type { TaskCache } from './nodes/task';
import type { AnyPlan } from './plan';

/**
 * Every live node, and where identity is decided: two requests reach the
 * same node only within one graph.
 *
 * Each kind of node keeps a cache of its own, because each kind is
 * identified differently. Private to the library: consumers reach a graph
 * through a controller.
 */
export interface Graph {
  /** Live task nodes, identified by task and input. */
  readonly tasks: TaskCache;

  /** Live constant nodes, identified by value. */
  readonly constants: ConstantCache;

  /** Live sequence nodes, identified by sequence and input. */
  readonly sequences: SequenceCache;

  /** Live gather nodes, identified by the nodes they gather. */
  readonly gathers: GatherCache;

  /**
   * Plans to request in place of others, by the plan replaced. Whoever
   * asks for a replaced plan, directly or through another, reaches its
   * stand-in. Absent unless a controller has replaced something.
   */
  substitutes: Map<AnyPlan, AnyPlan> | undefined;
}

/** An empty graph. */
export const createGraph = (): Graph => ({
  tasks: new Map(),
  constants: new Map(),
  sequences: new Map(),
  gathers: createGatherCache(),
  substitutes: undefined,
});
