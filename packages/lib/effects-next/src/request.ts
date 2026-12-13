import type { Graph } from './graph';
import { requestConstant, type ConstantNode } from './nodes/constant';
import { requestGather, type GatherNode } from './nodes/gather';
import { requestSequence, type SequenceNode } from './nodes/sequence';
import { requestTask, type TaskNode } from './nodes/task';
import type { Plan } from './plan';

/** One live position in a graph, of any kind. */
export type Node<Value = unknown> =
  | TaskNode<Value>
  | ConstantNode<Value>
  | SequenceNode<Value>
  | GatherNode<Value>;

/**
 * Reach the node a plan names when applied to an input, and take a hold
 * on it. Returns the node if it exists, in flight or finished, and starts
 * it otherwise.
 *
 * The node comes back at once. Its outcome says whether the value has.
 * Every request is owed one `release`.
 */
export const request = <Input, Value>(
  graph: Graph,
  plan: Plan<Input, Value>,
  input: Input,
): Node<Value> => {
  switch (plan.kind) {
    case 'task':
      return requestTask(graph, plan, input);
    case 'constant':
      return requestConstant(graph, plan);
    case 'sequence':
      return requestSequence(graph, plan, input);
    case 'gather':
      return requestGather(graph, plan, input);
  }
};
