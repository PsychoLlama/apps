import { createGraph, type Graph } from '../graph';
import { toPromise } from '../outcome';
import type { Mode, ModeOf, Plan, ValueOf } from '../plan';
import { request } from '../request';

/** What a test controller keeps. */
export interface TestState {
  /** The graph this controller reaches. Each test has one of its own. */
  readonly graph: Graph;
}

/** A plan's value as its mode delivers it: at once, or by promise. */
export type Produced<Value, PlanMode extends Mode> = PlanMode extends 'sync'
  ? Value
  : Promise<Value>;

/**
 * Request a complete plan and return what it produces. A `sync` plan
 * returns its value. An `async` plan returns a promise, even when the
 * value is already in.
 */
export const run = <Subject extends Plan<void, unknown>>(
  state: TestState,
  plan: Subject,
): Produced<ValueOf<Subject>, ModeOf<Subject>> => {
  const { outcome } = request(state.graph, plan, undefined);
  const immediate = outcome.status === 'ready' && !outcome.waited;

  return (immediate ? outcome.value : toPromise(outcome)) as Produced<
    ValueOf<Subject>,
    ModeOf<Subject>
  >;
};

/** How a test reaches a graph. */
export interface TestController {
  /**
   * Request a complete plan and return what it produces: the value of a
   * `sync` plan, a promise of the value of an `async` one.
   */
  run<Subject extends Plan<void, unknown>>(
    plan: Subject,
  ): Produced<ValueOf<Subject>, ModeOf<Subject>>;
}

/** A controller on a fresh graph. Nothing carries between tests. */
export const createTestController = (): TestController => {
  const state: TestState = { graph: createGraph() };

  return {
    run: (plan) => run(state, plan),
  };
};
