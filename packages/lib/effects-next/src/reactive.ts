const REACTIVE = Symbol('reactive');

/**
 * A value that changes on its own, such as a piece of state. A task
 * produces one when what it made is to be read again and again, not
 * taken once.
 *
 * Nobody downstream handles this wrapper. Each is given the value:
 *
 * - A component reads it through the hooks, and follows its changes.
 * - A step that depends on it is given the value as it stood when that
 *   step was requested. The graph does not follow the changes: a node
 *   is produced once.
 * - A test is given the value as it stands when it asks.
 */
export interface Reactive<Value> {
  readonly [REACTIVE]: true;

  /** The value as it stands now. */
  readonly read: () => Value;
}

/**
 * Mark a value as one that changes on its own, given how to read it.
 * Pair it with a teardown through `withTeardown` like any other value.
 */
export const reactive = <Value>(read: () => Value): Reactive<Value> => ({
  [REACTIVE]: true,
  read,
});

/** A value as anything downstream sees it: read, if it is reactive. */
export type Unwrapped<Value> =
  Value extends Reactive<infer Inner> ? Inner : Value;

const isReactive = (value: unknown): value is Reactive<unknown> =>
  typeof value === 'object' && value !== null && REACTIVE in value;

/**
 * A value as anything downstream sees it. A reactive value is read
 * where this is called: call it where the read should be followed, and
 * outside reactivity where it should not.
 */
export const unwrap = <Value>(value: Value): Unwrapped<Value> =>
  (isReactive(value) ? value.read() : value) as Unwrapped<Value>;
