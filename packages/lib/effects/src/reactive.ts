const REACTIVE = Symbol('reactive');

/**
 * A value that changes on its own, such as a piece of state. A task
 * produces one when what it made is to be read again and again, not
 * taken once.
 *
 * Nobody downstream handles this wrapper:
 *
 * - A component reads the value through the hooks, and follows its
 *   changes.
 * - A step that depends on it is given `read`, the accessor. The graph
 *   does not follow the changes: the step is produced once, and reading
 *   the accessor while it is gives the value as it stands. It can keep
 *   the accessor to read later, or build another reactive value on it.
 * - A test is given the accessor too.
 *
 * Following a value takes a framework. This is only of use where Solid
 * is, though nothing here depends on it.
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

/** A value as a component sees it: read, if it is reactive. */
export type Unwrapped<Value> =
  Value extends Reactive<infer Inner> ? Inner : Value;

/**
 * A value as a step that depends on it is given it: the accessor, if it
 * is reactive.
 */
export type AsDependency<Value> =
  Value extends Reactive<infer Inner> ? () => Inner : Value;

const isReactive = (value: unknown): value is Reactive<unknown> =>
  typeof value === 'object' && value !== null && REACTIVE in value;

/**
 * A value as a component sees it. A reactive value is read where this
 * is called, so call it where the read should be followed.
 */
export const unwrap = <Value>(value: Value): Unwrapped<Value> =>
  (isReactive(value) ? value.read() : value) as Unwrapped<Value>;

/** A value as a step that depends on it is given it. Reads nothing. */
export const asDependency = <Value>(value: Value): AsDependency<Value> =>
  (isReactive(value) ? value.read : value) as AsDependency<Value>;
