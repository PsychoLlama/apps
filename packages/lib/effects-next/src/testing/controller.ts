import { createGraph, type Graph } from '../graph';
import { toPromise } from '../outcome';
import type { AnyPlan, Mode, ModeOf, Plan, ValueOf } from '../plan';
import { release } from '../release';
import { request, type Node } from '../request';

/** What a test controller keeps. */
export interface TestState {
  /** The graph this controller reaches. Each test has one of its own. */
  readonly graph: Graph;

  /**
   * The node this controller holds for each plan it has run. One hold
   * for each plan, however many times it is run.
   */
  readonly held: Map<AnyPlan, Node>;
}

/** A plan's value as its mode delivers it: at once, or by promise. */
export type Delivered<Value, PlanMode extends Mode> = PlanMode extends 'sync'
  ? Value
  : Promise<Value>;

/**
 * Request a complete plan, hold it, and return what it produces. A `sync`
 * plan returns its value. An `async` plan returns a promise, even when
 * the value is already in.
 */
export const run = <Subject extends Plan<void, unknown>>(
  state: TestState,
  plan: Subject,
): Delivered<ValueOf<Subject>, ModeOf<Subject>> => {
  let node = state.held.get(plan);
  if (!node) {
    node = request(state.graph, plan, undefined);
    state.held.set(plan, node);
  }

  const { outcome } = node;
  const immediate = outcome.status === 'ready' && !outcome.waited;

  return (immediate ? outcome.value : toPromise(outcome)) as Delivered<
    ValueOf<Subject>,
    ModeOf<Subject>
  >;
};

/** Release the hold on a plan that was run, and wait for any teardown. */
export const releasePlan = async (
  state: TestState,
  plan: AnyPlan,
): Promise<void> => {
  const node = state.held.get(plan);
  if (!node) return;

  state.held.delete(plan);
  await release(state.graph, node);
};

/** Release every hold, and wait for all teardown to finish. */
export const releaseAll = async (state: TestState): Promise<void> => {
  const plans = [...state.held.keys()];
  await Promise.all(plans.map((plan) => releasePlan(state, plan)));
};

/** How a test reaches a graph. */
export interface TestController extends AsyncDisposable {
  /**
   * Request a complete plan, hold it, and return what it produces: the
   * value of a `sync` plan, a promise of the value of an `async` one.
   *
   * The plan stays held until it is released or the controller is
   * disposed.
   */
  run<Subject extends Plan<void, unknown>>(
    plan: Subject,
  ): Delivered<ValueOf<Subject>, ModeOf<Subject>>;

  /**
   * Release the hold on a plan that was run. Resolves once anything torn
   * down as a result has finished.
   */
  release(plan: Plan<void, unknown>): Promise<void>;
}

/**
 * A controller on a fresh graph. Nothing carries between tests. Bind it
 * with `await using` to release everything it holds when the test ends.
 */
export const createTestController = (): TestController => {
  const state: TestState = { graph: createGraph(), held: new Map() };

  return {
    run: (plan) => run(state, plan),
    release: (plan) => releasePlan(state, plan),
    [Symbol.asyncDispose]: () => releaseAll(state),
  };
};
