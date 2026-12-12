import { ReleasedError } from '../errors';
import type { Graph } from '../graph';
import {
  ignore,
  isPromiseLike,
  pending,
  ready,
  settle,
  type Outcome,
} from '../outcome';
import type { Mode, Typed } from '../plan';
import {
  teardownOf,
  valueOf,
  type Produced,
  type Teardown,
  type WithTeardown,
} from '../teardown';
import {
  findNode,
  removeNode,
  storeNode,
  type InputCache,
} from './input-cache';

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

  /** Does the work. Runs once in the life of each node. */
  readonly produce: (
    input: Input,
  ) => Produced<Value> | PromiseLike<Produced<Value>>;
}

/** The value in what work hands back, with any teardown set aside. */
type ValueOfProduced<Result> =
  Result extends WithTeardown<infer Value> ? Value : Result;

/** Whether a teardown that returns `Ended` is sure to finish at once. */
type ModeOfTeardown<Ended> = unknown extends Ended
  ? Mode
  : Ended extends PromiseLike<unknown>
    ? Mode
    : 'sync';

/**
 * A task is `async` if its work returns a promise, and `sync` if it
 * returns a plain value and its teardown finishes at once.
 *
 * A plain value whose teardown takes time is either: there at once the
 * first time, but a request that arrives during teardown has to wait.
 */
type ModeOfResult<Result> =
  Result extends PromiseLike<unknown>
    ? 'async'
    : Result extends WithTeardown<unknown, infer Ended>
      ? ModeOfTeardown<Ended>
      : 'sync';

/**
 * Describe work that produces a value from an input. Return the value,
 * or a promise of it. Return `withTeardown(value, teardown)` if what was
 * made has to be torn down.
 */
export const task = <Input, Result>(
  produce: (input: Input) => Result,
): Task<Input, ValueOfProduced<Awaited<Result>>, ModeOfResult<Result>> => ({
  kind: 'task',
  produce: produce as (
    input: Input,
  ) => Produced<ValueOfProduced<Awaited<Result>>>,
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

  /**
   * How many requests have not been released yet. The node lives while
   * this is above zero.
   */
  holds: number;

  /** Undoes the work. Known once the value is in, if it has any. */
  teardown: Teardown<Value> | undefined;

  /**
   * Set when the last hold is released and ending the node takes time.
   * Settles when teardown has finished. A request that arrives before
   * then starts a new node that waits for this.
   */
  ending: Promise<void> | undefined;
}

/** Live task nodes, by task and input. */
export type TaskCache = InputCache<Task<never, unknown>, TaskNode>;

/**
 * Reach the node for a task and input, and hold it. Runs the task if the
 * node is new. If the last node for this task and input is still tearing
 * down, the new one starts once that has finished.
 */
export const requestTask = <Input, Value>(
  graph: Graph,
  plan: Task<Input, Value>,
  input: Input,
): TaskNode<Value> => {
  const existing = findNode(graph.tasks, plan, input) as
    TaskNode<Value> | undefined;

  if (existing && !existing.ending) {
    existing.holds++;
    return existing;
  }

  // Two lives of one task and input never overlap. Work nobody is still
  // waiting for by the time its turn comes is never started.
  const started = existing?.ending
    ? existing.ending.then(() => {
        if (node.holds === 0) throw new ReleasedError();
        return plan.produce(input);
      })
    : plan.produce(input);

  const node: TaskNode<Value> = {
    kind: 'task',
    task: plan,
    input,
    holds: 1,
    ending: undefined,
    teardown: isPromiseLike(started) ? undefined : teardownOf(started),
    outcome: isPromiseLike(started)
      ? pending(
          Promise.resolve(started).then((produced) => {
            node.teardown = teardownOf(produced);
            return valueOf(produced);
          }),
        )
      : ready(valueOf(started)),
  };

  settle(node);
  storeNode(graph.tasks, plan, input, node);
  return node;
};

/**
 * Give up one hold. The last one tears the node down, after its work has
 * finished if that is still in flight.
 */
export const releaseTask = (
  graph: Graph,
  node: TaskNode,
): Promise<void> | undefined => {
  node.holds--;
  if (node.holds > 0) return undefined;

  // Work that never produced a value has nothing to tear down.
  const { outcome } = node;
  const ended =
    outcome.status === 'ready'
      ? node.teardown?.(outcome.value)
      : outcome.promise.then((value) => node.teardown?.(value), ignore);

  if (!isPromiseLike(ended)) {
    removeNode(graph.tasks, node.task, node.input, node);
    return undefined;
  }

  node.ending = Promise.resolve(ended).then(() => {
    removeNode(graph.tasks, node.task, node.input, node);
  });

  return node.ending;
};
