const TEARDOWN = Symbol('teardown');

/**
 * Undoes what a task did. Given the value the task produced.
 *
 * Declared through a method so that a teardown for one type of value can
 * stand in for a teardown of a wider type. The graph only ever hands a
 * teardown the value it came with.
 */
export type Teardown<Value, Ended = unknown> = {
  teardown(this: void, value: Value): Ended;
}['teardown'];

/**
 * A value together with how to tear it down. A task returns one when what
 * it made has to be closed, stopped, or unsubscribed.
 */
export interface WithTeardown<Value, Ended = unknown> {
  readonly [TEARDOWN]: true;

  /** What the task produced. This is what the next step is given. */
  readonly value: Value;

  /** Runs once, when the last hold on the node is released. */
  readonly teardown: Teardown<Value, Ended>;
}

/** What a task's work may hand back: a bare value, or one with teardown. */
export type Produced<Value> = Value | WithTeardown<Value>;

/**
 * Pair a value with its teardown. The teardown runs when nothing holds
 * the value any longer, and may return a promise if it takes time.
 */
export const withTeardown = <Value, Ended>(
  value: Value,
  teardown: Teardown<Value, Ended>,
): WithTeardown<Value, Ended> => ({ [TEARDOWN]: true, value, teardown });

const hasTeardown = <Value>(
  produced: Produced<Value>,
): produced is WithTeardown<Value> =>
  typeof produced === 'object' && produced !== null && TEARDOWN in produced;

/** The value in what a task handed back. */
export const valueOf = <Value>(produced: Produced<Value>): Value =>
  hasTeardown(produced) ? produced.value : produced;

/** The teardown in what a task handed back, if it came with one. */
export const teardownOf = <Value>(
  produced: Produced<Value>,
): Teardown<Value> | undefined =>
  hasTeardown(produced) ? produced.teardown : undefined;
