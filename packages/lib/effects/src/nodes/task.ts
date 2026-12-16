import { ReleasedError, TeardownError } from '../errors';
import type { Graph } from '../graph';
import {
  failed,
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
  : [Extract<Ended, PromiseLike<unknown>>] extends [never]
    ? 'sync'
    : Mode;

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
  // `NoInfer` keeps the input coming from the work alone. Written inline
  // in a `seq` or `gather`, a task that takes nothing would otherwise
  // pick up an input type from the list it sits in.
): Task<
  NoInfer<Input>,
  ValueOfProduced<Awaited<Result>>,
  ModeOfResult<Result>
> => ({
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

/** A task node before its work has been started. */
type Unstarted<Value> = Omit<TaskNode<Value>, 'outcome'>;

/** Keep the teardown that came with what a task handed back. */
const adopt = <Value>(
  node: Unstarted<Value>,
  produced: Produced<Value>,
): Value => {
  node.teardown = teardownOf(produced);
  return valueOf(produced);
};

/**
 * Start a node's work, after `previous` if the last node for the same
 * task and input is still tearing down. Work that throws fails the node
 * the same as work that rejects.
 */
const start = <Input, Value>(
  node: Unstarted<Value>,
  plan: Task<Input, Value>,
  input: Input,
  previous: Promise<void> | undefined,
): Outcome<Value> => {
  // Two lives of one task and input never overlap. Work nobody is still
  // waiting for by the time its turn comes is never started.
  if (previous) {
    return pending(
      previous
        .then(() => {
          if (node.holds === 0) throw new ReleasedError();
          return plan.produce(input);
        })
        .then((produced) => adopt(node, produced)),
    );
  }

  try {
    const produced = plan.produce(input);

    return isPromiseLike(produced)
      ? pending(Promise.resolve(produced).then((it) => adopt(node, it)))
      : ready(adopt(node, produced));
  } catch (error) {
    return failed(error);
  }
};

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

  // Starting the work may set `teardown`, so the rest of the node has to
  // exist before it has an outcome.
  const unstarted: Unstarted<Value> = {
    kind: 'task',
    task: plan,
    input,
    holds: 1,
    teardown: undefined,
    ending: undefined,
  };

  const node: TaskNode<Value> = Object.assign(unstarted, {
    outcome: start(unstarted, plan, input, existing?.ending),
  });

  settle(node);
  storeNode(graph.tasks, plan, input, node);
  return node;
};

/**
 * Run a node's teardown on the value it produced. A teardown that throws
 * or rejects is added to `failures`, never passed on: whatever is waiting
 * for this node to end carries on regardless.
 */
const tearDown = <Value>(
  node: TaskNode<Value>,
  value: Value,
  failures: TeardownError[],
): Promise<void> | undefined => {
  try {
    const ended = node.teardown?.(value);
    if (!isPromiseLike(ended)) return undefined;

    return Promise.resolve(ended).then(ignore, (error: unknown) => {
      failures.push(new TeardownError(error));
    });
  } catch (error) {
    failures.push(new TeardownError(error));
    return undefined;
  }
};

/**
 * Give up one hold. The last one tears the node down, after its work has
 * finished if that is still in flight. Work that failed produced nothing
 * to tear down. A teardown that fails is added to `failures`.
 */
export const releaseTask = (
  graph: Graph,
  node: TaskNode,
  failures: TeardownError[],
): Promise<void> | undefined => {
  node.holds--;
  if (node.holds > 0) return undefined;

  const { outcome } = node;
  const ended =
    outcome.status === 'ready'
      ? tearDown(node, outcome.value, failures)
      : outcome.status === 'pending'
        ? outcome.promise.then(
            (value) => tearDown(node, value, failures),
            ignore,
          )
        : undefined;

  if (!ended) {
    removeNode(graph.tasks, node.task, node.input, node);
    return undefined;
  }

  node.ending = ended.then(() => {
    removeNode(graph.tasks, node.task, node.input, node);
  });

  return node.ending;
};
