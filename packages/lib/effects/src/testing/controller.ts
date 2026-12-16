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

/**
 * What a test controller keeps. It is also the controller of the
 * components rendered under its render context, so they and the test
 * reach one graph.
 */
export interface TestState extends ComponentController {
  /** The graph this controller reaches. Each test has one of its own. */
  readonly graph: Graph;

  /**
   * The node this controller holds for each plan it has run. One hold
   * for each plan, however many times it is run.
   */
  readonly held: Map<AnyPlan, Node>;

  /**
   * The node behind each hold taken with `use` and not yet released. A
   * node is here once for each such hold.
   */
  readonly scoped: Set<{ readonly node: Node }>;

  /**
   * Teardowns that failed with nobody left to take them: no error
   * boundary still mounted, or a `use` scope that had already ended.
   * Always kept here, and raised when the controller is disposed.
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
  state: TestState,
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
 * One hold on a plan, for a test that decides when it ends. Bind it
 * with `await using`: leaving the scope releases the hold, waits for
 * any teardown, and throws if a teardown failed.
 *
 * If the plan's work is still in flight, leaving the scope does not wait
 * for it. The controller's disposal does, and raises any failure.
 *
 * Call it for what the plan produces: the value of a `sync` plan, a
 * promise of the value of an `async` one. The call throws or rejects if
 * the plan failed.
 */
export interface Hold<
  Subject extends Plan<void, unknown>,
> extends AsyncDisposable {
  (): Delivered<ValueOf<Subject>, ModeOf<Subject>>;
}

/**
 * Request a complete plan and hold it until the hold is disposed. Each
 * call is a hold of its own, apart from any other and from `run`'s.
 */
export const use = <Subject extends Plan<void, unknown>>(
  state: TestState,
  plan: Subject,
): Hold<Subject> => {
  const mine = {
    node: outsideReactivity(() => request(state.graph, plan, undefined)),
  };
  state.scoped.add(mine);

  return Object.assign(() => deliver<Subject>(mine.node), {
    [Symbol.asyncDispose]: async () => {
      // Released once, however many times it is disposed.
      if (!state.scoped.delete(mine)) return;

      const failures: TeardownError[] = [];
      const inFlight = mine.node.outcome.status === 'pending';
      const ending = release(state.graph, mine.node, failures);

      // The release waits for the work to land, and that may take the
      // test moving past this scope. Leave it to the controller.
      if (ending && inFlight) {
        const teardown = ending.then(() => {
          state.unclaimed.push(...failures);
          state.teardowns.delete(teardown);
        });
        state.teardowns.add(teardown);
        return;
      }

      await ending;
      raise(failures);
    },
  });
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
  state: TestState,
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
  state: TestState,
  plan: AnyPlan,
): Promise<void> => {
  const failures: TeardownError[] = [];
  await drop(state, plan, failures);
  raise(failures);
};

/**
 * Release every hold, and wait for all teardown to finish, including
 * what components started when they unmounted and what `use` scopes left
 * in flight. Rejects if a teardown failed, or if one failed earlier with
 * nobody left to take it.
 */
export const releaseAll = async (state: TestState): Promise<void> => {
  const failures: TeardownError[] = [];
  const plans = [...state.held.keys()];
  const scoped = [...state.scoped];
  state.scoped.clear();

  await Promise.all([
    ...plans.map((plan) => Promise.resolve(drop(state, plan, failures))),
    ...scoped.map(({ node }) =>
      Promise.resolve(release(state.graph, node, failures)),
    ),
    ...state.teardowns,
  ]);

  raise([...failures, ...state.unclaimed.splice(0)]);
};

/** How a test reaches a graph. */
export interface TestController extends AsyncDisposable {
  /**
   * Request a complete plan, hold it, and return what it produces: the
   * value of a `sync` plan, a promise of the value of an `async` one. A
   * plan that failed throws or rejects the same way.
   *
   * The plan stays held until it is released or the controller is
   * disposed.
   */
  run<Subject extends Plan<void, unknown>>(
    plan: Subject,
  ): Delivered<ValueOf<Subject>, ModeOf<Subject>>;

  /**
   * Request a complete plan and hold it for the scope it is bound in,
   * for a test that decides when the hold ends. Call the hold for what
   * the plan produces.
   *
   * Each call is a hold of its own. One left undisposed is released
   * with the controller.
   */
  use<Subject extends Plan<void, unknown>>(plan: Subject): Hold<Subject>;

  /**
   * Release the hold on a plan that was run. Resolves once anything torn
   * down as a result has finished, and rejects with a `TeardownError` if
   * a teardown failed.
   */
  release(plan: Plan<void, unknown>): Promise<void>;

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
    scoped: new Set(),
    unclaimed: [],
    teardowns: new Set(),
  };

  return {
    run: (plan) => run(state, plan),
    use: (plan) => use(state, plan),
    release: (plan) => releasePlan(state, plan),
    replace: (plan, standIn) => replace(state, plan, standIn),
    createRenderContext: () => createRenderContext(state),
    [Symbol.asyncDispose]: () => releaseAll(state),
  };
};
