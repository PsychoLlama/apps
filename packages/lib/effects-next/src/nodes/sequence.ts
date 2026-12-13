import { ReleasedError, type TeardownError } from '../errors';
import type { Graph } from '../graph';
import {
  failed,
  pending,
  ready,
  settle,
  toPromise,
  type Outcome,
} from '../outcome';
import type { AnyPlan, InputOf, Mode, ModeOf, Typed, ValueOf } from '../plan';
import { release } from '../release';
import { request, type Node } from '../request';
import {
  findNode,
  removeNode,
  storeNode,
  type InputCache,
} from './input-cache';

/**
 * Plans in order, each taking the value the one before it produced. This
 * is how one piece of work depends on another.
 */
export interface Sequence<
  Input,
  Value,
  PlanMode extends Mode = Mode,
> extends Typed<Input, Value, PlanMode> {
  readonly kind: 'sequence';

  /** The plans to request, first to last. */
  readonly steps: readonly AnyPlan[];
}

/** At least one plan. */
type Steps = readonly [AnyPlan, ...AnyPlan[]];

type Last<Plans extends Steps> = Plans extends readonly [
  ...AnyPlan[],
  infer Final,
]
  ? Final
  : never;

/**
 * What each step is given, position by position: the sequence's own
 * input, then the value of each step before.
 */
type Given<Plans extends readonly unknown[], Input> = Plans extends readonly [
  infer Head,
  ...infer Rest,
]
  ? [Input, ...Given<Rest, ValueOf<Head>>]
  : [];

type GivenAt<Plans extends Steps, Index> = Given<
  Plans,
  InputOf<Plans[0]>
>[Index & keyof Given<Plans, InputOf<Plans[0]>>];

// Mapped over the tuple so TypeScript infers `Plans` one step at a time,
// and a step that does not fit is reported at its own position.
type Chained<Plans extends Steps> = {
  readonly [Index in keyof Plans]: Plans[Index] &
    Typed<GivenAt<Plans, Index>, unknown>;
};

/** Whether one step always waits, never waits, or may do either. */
type Waits<Step> = Step extends unknown
  ? [ModeOf<Step>] extends ['async']
    ? 'always'
    : [ModeOf<Step>] extends ['sync']
      ? 'never'
      : 'sometimes'
  : never;

/**
 * A sequence is `async` if any step always waits, and `sync` if no step
 * ever does. Otherwise it may be either.
 */
type ModeOfSteps<Plans extends Steps> =
  'always' extends Waits<Plans[number]>
    ? 'async'
    : 'sometimes' extends Waits<Plans[number]>
      ? Mode
      : 'sync';

/**
 * Describe plans that run in order, each taking the value the one before
 * it produced. The sequence takes the first step's input and produces the
 * last step's value.
 */
export const seq = <const Plans extends Steps>(
  steps: Chained<Plans>,
): Sequence<InputOf<Plans[0]>, ValueOf<Last<Plans>>, ModeOfSteps<Plans>> => ({
  kind: 'sequence',
  steps,
});

/**
 * One sequence applied to one input. It requests its steps as their
 * inputs become known, and produces what the last one produces.
 *
 * The work is shared at the steps, not here: two sequences that pass
 * through the same task with the same input reach one task node.
 */
export interface SequenceNode<Value = unknown> {
  readonly kind: 'sequence';

  /** The sequence this node came from. Half of its identity. */
  readonly sequence: Sequence<never, unknown>;

  /** The input the sequence was applied to. The other half. */
  readonly input: unknown;

  /** Where the last step's value stands. Replaced once when it finishes. */
  outcome: Outcome<Value>;

  /**
   * How many requests have not been released yet. The node lives while
   * this is above zero.
   */
  holds: number;

  /**
   * The step nodes requested so far, first to last. The sequence holds
   * each one until it ends, then releases them last to first.
   */
  readonly steps: Node[];
}

/** Live sequence nodes, by sequence and input. */
export type SequenceCache = InputCache<Sequence<never, unknown>, SequenceNode>;

/** The parts of a sequence node its walk works on. */
type Walk = Pick<SequenceNode, 'sequence' | 'holds' | 'steps'>;

/**
 * Request the steps from `index` on, handing each the value before it.
 * Steps that are ready are walked through at once. The walk only waits
 * where a step does, and stops there if the sequence has been released.
 * It stops for good at a step that fails.
 */
const advance = (
  graph: Graph,
  walk: Walk,
  index: number,
  given: unknown,
  waited: boolean,
): Outcome<unknown> => {
  const plan = walk.sequence.steps[index];
  if (!plan) return ready(given, waited);

  // A step can only be found once the one before it has a value, because
  // that value is part of the step's identity.
  const step = request(graph, plan, given as never);
  const { outcome } = step;
  walk.steps.push(step);

  switch (outcome.status) {
    case 'ready':
      return advance(
        graph,
        walk,
        index + 1,
        outcome.value,
        waited || outcome.waited,
      );

    // A step that fails fails the sequence. The steps after it are never
    // requested.
    case 'failed':
      return failed(outcome.error, waited || outcome.waited);

    case 'pending':
      return pending(
        outcome.promise.then((value) => {
          if (walk.holds === 0) throw new ReleasedError();
          return toPromise(advance(graph, walk, index + 1, value, true));
        }),
      );
  }
};

/**
 * Reach the node for a sequence and input, and hold it. Starts its steps
 * if the node is new.
 */
export const requestSequence = <Input, Value>(
  graph: Graph,
  plan: Sequence<Input, Value>,
  input: Input,
): SequenceNode<Value> => {
  const existing = findNode(graph.sequences, plan, input);
  if (existing) {
    existing.holds++;
    return existing as SequenceNode<Value>;
  }

  // The walk fills in `steps` as it goes, so it needs the rest of the
  // node before the node has an outcome.
  const walk: Omit<SequenceNode, 'outcome'> = {
    kind: 'sequence',
    sequence: plan,
    input,
    holds: 1,
    steps: [],
  };

  const node: SequenceNode<Value> = Object.assign(walk, {
    outcome: advance(graph, walk, 0, input, false) as Outcome<Value>,
  });

  settle(node);
  storeNode(graph.sequences, plan, input, node);
  return node;
};

/** Release the steps from `index` back to the first, one at a time. */
const unwind = (
  graph: Graph,
  steps: readonly Node[],
  index: number,
  failures: TeardownError[],
): Promise<void> | undefined => {
  const step = steps[index];
  if (!step) return undefined;

  // A step is torn down before the one that fed it, however long that
  // takes.
  const ending = release(graph, step, failures);

  return ending
    ? ending.then(() => unwind(graph, steps, index - 1, failures))
    : unwind(graph, steps, index - 1, failures);
};

/**
 * Give up one hold. The last one ends the sequence: it stops requesting
 * steps and releases the ones it has, last to first.
 *
 * A sequence has nothing of its own to tear down, so a new request
 * starts a new node at once. Any waiting happens at the steps, and any
 * teardown of theirs that fails is added to `failures`.
 */
export const releaseSequence = (
  graph: Graph,
  node: SequenceNode,
  failures: TeardownError[],
): Promise<void> | undefined => {
  node.holds--;
  if (node.holds > 0) return undefined;

  removeNode(graph.sequences, node.sequence, node.input, node);
  return unwind(graph, node.steps, node.steps.length - 1, failures);
};
