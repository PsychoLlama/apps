import type { Component, ParentProps } from 'solid-js';
import type { TeardownError } from '../errors';
import { createGraph, type Graph } from '../graph';
import { toPromise } from '../outcome';
import type {
  AnyPlan,
  InputOf,
  Mode,
  ModeOf,
  Plan,
  Typed,
  ValueOf,
} from '../plan';
import { asDependency, type AsDependency } from '../reactive';
import { release } from '../release';
import { request, type Node } from '../request';
import type { ComponentController } from '../solid/controller';
import { outsideReactivity } from '../solid/outside';
import { createRenderContext } from './render-context';

/** What a holder of plans keeps: a controller, or a scope made from one. */
export interface HolderState {
  /** The graph plans are requested from. Each test has one of its own. */
  readonly graph: Graph;

  /**
   * The node held for each plan that was run. One hold for each plan,
   * however many times it is run.
   */
  readonly held: Map<AnyPlan, Node>;
}

/**
 * What a test controller keeps. It is also the controller of the
 * components rendered under its render context, so they and the test
 * reach one graph.
 */
export interface TestState extends HolderState, ComponentController {
  /**
   * Every scope made from this controller, ended or not. Whatever they
   * still hold is released with the controller.
   */
  readonly scopes: Set<HolderState>;

  /**
   * Teardowns that failed with nobody left to take them: no error
   * boundary still mounted, or a scope that had already ended. Always
   * kept here, and raised when the controller is disposed.
   */
  readonly unclaimed: TeardownError[];
}

/**
 * A plan's value as its mode delivers it: at once, or by promise. A
 * reactive value is delivered as its accessor, as a step that depends
 * on it would be given it.
 */
export type Delivered<Value, PlanMode extends Mode> = PlanMode extends 'sync'
  ? AsDependency<Value>
  : Promise<AsDependency<Value>>;

/**
 * What a node produced, as its plan's mode delivers it. A `sync` plan
 * gives its value, or throws if it failed. An `async` plan gives a
 * promise, even when it has already settled.
 */
const deliver = <Subject extends Plan<void, unknown>>(
  node: Node,
): Delivered<ValueOf<Subject>, ModeOf<Subject>> => {
  type Result = Delivered<ValueOf<Subject>, ModeOf<Subject>>;

  const { outcome } = node;
  if (outcome.status === 'pending' || outcome.waited) {
    return toPromise(outcome).then(asDependency) as Result;
  }

  if (outcome.status === 'failed') throw outcome.error;
  return asDependency(outcome.value) as Result;
};

/**
 * Request a complete plan, hold it, and return what it produces. A `sync`
 * plan returns its value, or throws if it failed. An `async` plan returns
 * a promise, even when it has already settled.
 */
export const run = <Subject extends Plan<void, unknown>>(
  state: HolderState,
  plan: Subject,
): Delivered<ValueOf<Subject>, ModeOf<Subject>> => {
  let node = state.held.get(plan);
  if (!node) {
    node = outsideReactivity(() => request(state.graph, plan, undefined));
    state.held.set(plan, node);
  }

  return deliver<Subject>(node);
};

/**
 * A plan that can take another's place: it accepts the same input and
 * produces the same value, no later than the plan it replaces would.
 */
export type StandIn<Subject> = AnyPlan &
  Typed<InputOf<Subject>, ValueOf<Subject>, ModeOf<Subject>>;

/**
 * Request `standIn` wherever `plan` is asked for from now on, directly
 * or as part of another plan.
 */
export const replace = <Subject extends AnyPlan>(
  state: TestState,
  plan: Subject,
  standIn: StandIn<Subject>,
): void => {
  state.graph.substitutes ??= new Map();
  state.graph.substitutes.set(plan, standIn);
};

/**
 * Throw the teardown failures a release came back with, so that a test
 * which does not expect one fails.
 */
const raise = (failures: readonly TeardownError[]): void => {
  const [first] = failures;

  if (failures.length > 1) {
    throw new AggregateError(failures, 'Several teardowns failed.');
  }

  if (first) throw first;
};

/** Give up the hold on a plan that was run. */
const drop = (
  state: HolderState,
  plan: AnyPlan,
  failures: TeardownError[],
): Promise<void> | undefined => {
  const node = state.held.get(plan);
  if (!node) return undefined;

  state.held.delete(plan);
  return release(state.graph, node, failures);
};

/**
 * Release the hold on a plan that was run, and wait for any teardown.
 * Rejects if a teardown failed.
 */
export const releasePlan = async (
  state: HolderState,
  plan: AnyPlan,
): Promise<void> => {
  const failures: TeardownError[] = [];
  await drop(state, plan, failures);
  raise(failures);
};

/** Start a scope on the controller's graph, holding nothing yet. */
export const createScope = (state: TestState): TestScope => {
  const scope: HolderState = { graph: state.graph, held: new Map() };
  state.scopes.add(scope);

  return {
    run: (plan) => run(scope, plan),
    release: (plan) => releasePlan(scope, plan),
    [Symbol.asyncDispose]: () => endScope(state, scope),
  };
};

/**
 * Release every hold a scope has, and wait for teardown. Rejects if a
 * teardown failed. Work still in flight is left to the controller.
 */
const endScope = async (
  state: TestState,
  scope: HolderState,
): Promise<void> => {
  const failures: TeardownError[] = [];
  const endings: Promise<void>[] = [];

  for (const [plan, node] of [...scope.held]) {
    const inFlight = node.outcome.status === 'pending';
    const late: TeardownError[] = [];
    const ending = drop(scope, plan, inFlight ? late : failures);
    if (!ending) continue;

    if (!inFlight) {
      endings.push(ending);
      continue;
    }

    // The release waits for the work to land, and that may take the
    // test moving past this scope. Leave it to the controller.
    const teardown = ending.then(() => {
      state.unclaimed.push(...late);
      state.teardowns.delete(teardown);
    });
    state.teardowns.add(teardown);
  }

  await Promise.all(endings);
  raise(failures);
};

/**
 * Release every hold, and wait for all teardown to finish, including
 * what components started when they unmounted and what scopes left in
 * flight. Rejects if a teardown failed, or if one failed earlier with
 * nobody left to take it.
 */
export const releaseAll = async (state: TestState): Promise<void> => {
  const failures: TeardownError[] = [];
  const endings = [state, ...state.scopes].flatMap((holder) =>
    [...holder.held.keys()].map((plan) => drop(holder, plan, failures)),
  );

  await Promise.all([...endings, ...state.teardowns]);

  raise([...failures, ...state.unclaimed.splice(0)]);
};

/**
 * Holds plans on its controller's graph until it ends. Reach for one when
 * a test decides when a hold ends, or needs a second hold on a plan. Bind
 * it with `await using`: leaving the scope releases everything it holds,
 * waits for teardown, and throws if a teardown failed.
 *
 * Work still in flight is not waited for. The controller's disposal does
 * that, and raises any failure.
 */
export interface TestScope extends AsyncDisposable {
  /**
   * Request a complete plan, hold it, and return what it produces: the
   * value of a `sync` plan, a promise of the value of an `async` one. A
   * plan that failed throws or rejects the same way.
   *
   * The plan stays held until it is released or its holder is disposed.
   */
  run<Subject extends Plan<void, unknown>>(
    plan: Subject,
  ): Delivered<ValueOf<Subject>, ModeOf<Subject>>;

  /**
   * Release the hold on a plan that was run. Resolves once anything torn
   * down as a result has finished, and rejects with a `TeardownError` if
   * a teardown failed.
   */
  release(plan: Plan<void, unknown>): Promise<void>;
}

/** How a test reaches a graph. */
export interface TestController extends TestScope {
  /**
   * Start a scope that holds plans on this controller's graph, apart from
   * the controller's own holds and any other scope's. A plan they share
   * runs once, and lives until the last of them lets go.
   *
   * A scope left undisposed is released with the controller.
   */
  createScope(): TestScope;

  /**
   * Put a stand-in in place of a plan: a fake for a platform capability,
   * or a task that fails. Everything that depends on the plan gets the
   * stand-in instead, and the plan's own work never runs.
   *
   * Applies to requests made afterwards, so replace before running.
   */
  replace<Subject extends AnyPlan>(
    plan: Subject,
    standIn: StandIn<Subject>,
  ): void;

  /**
   * A root to render components under, in place of `<EffectsRoot>`.
   * They reach this controller's graph, so they share what the test
   * runs, and get the stand-ins it put in place.
   *
   * Unmount before the controller is disposed. A teardown that fails
   * with no error boundary left mounted to take it fails the disposal.
   */
  createRenderContext(): Component<ParentProps>;
}

/**
 * A controller on a fresh graph. Nothing carries between tests. Bind it
 * with `await using` to release everything it holds when the test ends.
 */
export const createTestController = (): TestController => {
  const state: TestState = {
    graph: createGraph(),
    held: new Map(),
    scopes: new Set(),
    unclaimed: [],
    teardowns: new Set(),
  };

  return {
    run: (plan) => run(state, plan),
    release: (plan) => releasePlan(state, plan),
    createScope: () => createScope(state),
    replace: (plan, standIn) => replace(state, plan, standIn),
    createRenderContext: () => createRenderContext(state),
    [Symbol.asyncDispose]: () => releaseAll(state),
  };
};
