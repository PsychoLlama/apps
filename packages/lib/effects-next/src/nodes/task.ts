import type { Graph } from '../graph';
import { outcomeOf, settle, type Outcome } from '../outcome';
import type { Mode, Typed } from '../plan';
import { findNode, storeNode, type InputCache } from './input-cache';

/**
 * Work that produces a value from an input: opening a connection,
 * starting a worker. A task is identified by reference, so two tasks that
 * read the same are still two.
 */
export interface Task<Input, Value, PlanMode extends Mode = Mode> extends Typed<
  Input,
  Value,
  PlanMode
> {
  readonly kind: 'task';

  /** Does the work. Runs once for each node. */
  readonly produce: (input: Input) => Value | PromiseLike<Value>;
}

/** A task is `async` only if its work returns a promise. */
type ModeOfResult<Result> =
  Result extends PromiseLike<unknown> ? 'async' : 'sync';

/**
 * Describe work that produces a value from an input. Work that returns a
 * plain value makes a `sync` task; a promise makes it `async`.
 */
export const task = <Input, Result>(
  produce: (input: Input) => Result,
): Task<Input, Awaited<Result>, ModeOfResult<Result>> => ({
  kind: 'task',
  produce: produce as (input: Input) => Awaited<Result>,
});

/**
 * One task applied to one input. The same task and input reach the same
 * node, so the work is done once however many ask for it.
 */
export interface TaskNode<Value = unknown> {
  readonly kind: 'task';

  /** The task this node came from. Half of its identity. */
  readonly task: Task<never, unknown>;

  /** The input the task was applied to. The other half. */
  readonly input: unknown;

  /** Where the task's value stands. Replaced once when it finishes. */
  outcome: Outcome<Value>;
}

/** Live task nodes, by task and input. */
export type TaskCache = InputCache<Task<never, unknown>, TaskNode>;

/** Reach the node for a task and input, running the task if it is new. */
export const requestTask = <Input, Value>(
  graph: Graph,
  plan: Task<Input, Value>,
  input: Input,
): TaskNode<Value> => {
  const existing = findNode(graph.tasks, plan, input);
  if (existing) return existing as TaskNode<Value>;

  const node: TaskNode<Value> = {
    kind: 'task',
    task: plan,
    input,
    outcome: outcomeOf(plan.produce(input)),
  };

  settle(node);
  storeNode(graph.tasks, plan, input, node);
  return node;
};
