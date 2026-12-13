import type { TeardownError } from '../errors';
import type { Graph } from '../graph';
import { pending, ready, settle, toPromise, type Outcome } from '../outcome';
import type {
  AnyPlan,
  InputOf,
  Mode,
  ModeOfAll,
  Typed,
  ValueOf,
} from '../plan';
import { unwrap, type Unwrapped } from '../reactive';
import { release } from '../release';
import { request, type Node } from '../request';

/**
 * Plans side by side, each given the same input, producing their values
 * together. This is how one piece of work depends on several others.
 */
export interface Gather<
  Input,
  Value,
  PlanMode extends Mode = Mode,
> extends Typed<Input, Value, PlanMode> {
  readonly kind: 'gather';

  /** The plans to request, in the order their values are produced. */
  readonly branches: readonly AnyPlan[];
}

/** At least one plan. */
type Branches = readonly [AnyPlan, ...AnyPlan[]];

/** An input every branch accepts: all of what each one asks for. */
type InputOfAll<Plans extends Branches> = (
  Plans[number] extends infer Branch
    ? Branch extends unknown
      ? (input: InputOf<Branch>) => void
      : never
    : never
) extends (input: infer Input) => void
  ? Input
  : never;

/**
 * The value of each branch, position by position. A reactive value is
 * given as it stood when the branches were all in.
 */
type ValuesOf<Plans extends Branches> = {
  -readonly [Index in keyof Plans]: Unwrapped<ValueOf<Plans[Index]>>;
};

/**
 * Describe plans that run side by side on the same input. The gather
 * produces a tuple of their values, in order.
 */
export const gather = <const Plans extends Branches>(
  branches: Plans,
): Gather<InputOfAll<Plans>, ValuesOf<Plans>, ModeOfAll<Plans>> => ({
  kind: 'gather',
  branches,
});

/**
 * Several nodes taken together. It produces their values as a tuple,
 * made once and kept.
 *
 * A gather node is identified by the nodes it gathers, in order, and by
 * nothing else. Two gathers that reach the same branch nodes are one
 * node with one tuple, wherever they were written. Whatever takes that
 * tuple as its input is then found again by the next to ask.
 */
export interface GatherNode<Value = unknown> {
  readonly kind: 'gather';

  /** The nodes gathered, in order. All of this node's identity. */
  readonly branches: readonly Node[];

  /** Where the tuple of values stands. Replaced once when it finishes. */
  outcome: Outcome<Value>;

  /**
   * How many requests have not been released yet. The node lives while
   * this is above zero. Each branch is held until it ends.
   */
  holds: number;
}

/**
 * Live gather nodes, by the nodes they gather. A trie over the branch
 * list: one map lookup for each branch reaches the node.
 */
export interface GatherCache {
  /** The node gathering exactly the branches leading here, if it is live. */
  node: GatherNode | undefined;

  /** Longer branch lists that begin with the ones leading here. */
  readonly longer: Map<Node, GatherCache>;
}

/** A gather cache with nothing in it. */
export const createGatherCache = (): GatherCache => ({
  node: undefined,
  longer: new Map(),
});

/** The place in the cache for a list of branches, made if it is new. */
const locate = (cache: GatherCache, branches: readonly Node[]): GatherCache => {
  let place = cache;
  for (const branch of branches) {
    let next = place.longer.get(branch);
    if (!next) {
      next = createGatherCache();
      place.longer.set(branch, next);
    }

    place = next;
  }

  return place;
};

/**
 * Take a node out from under the branches from `index` on, and drop
 * every place left empty on the way back. Returns whether `place` itself
 * is now empty.
 */
const forget = (
  place: GatherCache,
  node: GatherNode,
  index: number,
): boolean => {
  const branch = node.branches[index];
  const next = branch && place.longer.get(branch);

  if (!branch) {
    if (place.node === node) place.node = undefined;
  } else if (next && forget(next, node, index + 1)) {
    place.longer.delete(branch);
  }

  return !place.node && place.longer.size === 0;
};

/**
 * The outcome of branches taken together: ready when all are, failed as
 * soon as one is, and pending otherwise.
 */
const combine = (branches: readonly Node[]): Outcome<unknown[]> => {
  const values: unknown[] = [];
  let waited = false;
  let waiting = false;

  for (const { outcome } of branches) {
    if (outcome.status === 'failed') return outcome;

    if (outcome.status === 'pending') waiting = true;
    else {
      values.push(unwrap(outcome.value));
      waited ||= outcome.waited;
    }
  }

  return waiting
    ? pending(
        Promise.all(branches.map((branch) => toPromise(branch.outcome))).then(
          (produced) => produced.map(unwrap),
        ),
      )
    : ready(values, waited);
};

/**
 * Reach the node for a gather and input, and hold it.
 *
 * Every branch is requested first, because the branch nodes are what
 * identify the gather node.
 */
export const requestGather = <Input, Value>(
  graph: Graph,
  plan: Gather<Input, Value>,
  input: Input,
): GatherNode<Value> => {
  const branches = plan.branches.map((branch) =>
    request(graph, branch, input as never),
  );

  const place = locate(graph.gathers, branches);
  const existing = place.node as GatherNode<Value> | undefined;

  if (existing) {
    // The node already holds each branch. Give back the holds just taken
    // to find it; none of them can be the last.
    for (const branch of branches) branch.holds--;

    existing.holds++;
    return existing;
  }

  const node: GatherNode<Value> = {
    kind: 'gather',
    branches,
    holds: 1,
    outcome: combine(branches) as Outcome<Value>,
  };

  settle(node);
  place.node = node;
  return node;
};

/**
 * Give up one hold. The last one ends the gather and releases every
 * branch. The branches do not depend on each other, so they are released
 * together.
 *
 * A gather has nothing of its own to tear down, so a new request starts
 * a new node at once. Any teardown of a branch that fails is added to
 * `failures`.
 */
export const releaseGather = (
  graph: Graph,
  node: GatherNode,
  failures: TeardownError[],
): Promise<void> | undefined => {
  node.holds--;
  if (node.holds > 0) return undefined;

  forget(graph.gathers, node, 0);

  const endings: Promise<void>[] = [];
  for (const branch of node.branches) {
    const ending = release(graph, branch, failures);
    if (ending) endings.push(ending);
  }

  return endings.length > 0
    ? Promise.all(endings).then(() => undefined)
    : undefined;
};
