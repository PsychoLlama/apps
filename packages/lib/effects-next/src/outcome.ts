/** A value that is there now. */
export interface Ready<Value> {
  readonly status: 'ready';

  /** The value produced. */
  readonly value: Value;

  /**
   * Whether anything had to be waited for on the way to this value. A
   * caller whose plan is typed `async` is owed a promise even once the
   * value is in.
   */
  readonly waited: boolean;
}

/** A value still on its way. */
export interface Pending<Value> {
  readonly status: 'pending';

  /** Settles with the value. Everyone who joins waits on this one. */
  readonly promise: Promise<Value>;
}

/**
 * Where a node's value stands. Work that finishes immediately is `ready`
 * from the start and never passes through a promise.
 */
export type Outcome<Value> = Ready<Value> | Pending<Value>;

/** An outcome that is there now. */
export const ready = <Value>(
  value: Value,
  waited: boolean = false,
): Ready<Value> => ({ status: 'ready', value, waited });

/** An outcome still on its way. */
export const pending = <Value>(promise: Promise<Value>): Pending<Value> => ({
  status: 'pending',
  promise,
});

const isPromiseLike = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null)?.then === 'function';

/** The outcome of what a task returned: pending only if it is a promise. */
export const outcomeOf = <Value>(
  produced: Value | PromiseLike<Value>,
): Outcome<Value> =>
  isPromiseLike(produced)
    ? pending(Promise.resolve(produced))
    : ready(produced);

/** An outcome's value as a promise, for a caller owed one. */
export const toPromise = <Value>(outcome: Outcome<Value>): Promise<Value> =>
  outcome.status === 'ready' ? Promise.resolve(outcome.value) : outcome.promise;

const ignore = (): void => {};

/**
 * Turn a node's pending outcome into a ready one when it finishes, so
 * whoever asks afterwards gets the value at once.
 */
export const settle = <Value>(node: { outcome: Outcome<Value> }): void => {
  if (node.outcome.status === 'ready') return;

  // A rejection stays on the promise itself, for whoever waits on it.
  node.outcome.promise.then((value) => {
    node.outcome = ready(value, true);
  }, ignore);
};
