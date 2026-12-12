import type { Graph } from '../graph';
import { pending, ready, settle, toPromise, type Outcome } from '../outcome';
import type { AnyPlan, InputOf, Mode, ModeOf, Typed, ValueOf } from '../plan';
import { request } from '../request';
import { findNode, storeNode, type InputCache } from './input-cache';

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

/** A sequence is `sync` only if every step is. */
type ModeOfSteps<Plans extends Steps> =
  'async' extends ModeOf<Plans[number]> ? 'async' : 'sync';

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
}

/** Live sequence nodes, by sequence and input. */
export type SequenceCache = InputCache<Sequence<never, unknown>, SequenceNode>;

/**
 * Request the steps from `index` on, handing each the value before it.
 * Steps that are ready are walked through at once. The walk only waits
 * where a step does.
 */
const advance = (
  graph: Graph,
  steps: readonly AnyPlan[],
  index: number,
  given: unknown,
  waited: boolean,
): Outcome<unknown> => {
  const step = steps[index];
  if (!step) return ready(given, waited);

  // A step can only be found once the one before it has a value, because
  // that value is part of the step's identity.
  const { outcome } = request(graph, step, given as never);

  return outcome.status === 'ready'
    ? advance(graph, steps, index + 1, outcome.value, waited || outcome.waited)
    : pending(
        outcome.promise.then((value) =>
          toPromise(advance(graph, steps, index + 1, value, true)),
        ),
      );
};

/** Reach the node for a sequence and input, starting its steps if new. */
export const requestSequence = <Input, Value>(
  graph: Graph,
  plan: Sequence<Input, Value>,
  input: Input,
): SequenceNode<Value> => {
  const existing = findNode(graph.sequences, plan, input);
  if (existing) return existing as SequenceNode<Value>;

  const node: SequenceNode<Value> = {
    kind: 'sequence',
    sequence: plan,
    input,
    outcome: advance(graph, plan.steps, 0, input, false) as Outcome<Value>,
  };

  settle(node);
  storeNode(graph.sequences, plan, input, node);
  return node;
};
