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

/** A value that will not arrive, because the work behind it failed. */
export interface Failed {
  readonly status: 'failed';

  /** What the work threw or rejected with. */
  readonly error: unknown;

  /** Whether anything had to be waited for before the failure. */
  readonly waited: boolean;
}

/**
 * Where a node's value stands. Work that finishes immediately is `ready`
 * or `failed` from the start and never passes through a promise.
 */
export type Outcome<Value> = Ready<Value> | Pending<Value> | Failed;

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

/** An outcome that will not arrive. */
export const failed = (error: unknown, waited: boolean = false): Failed => ({
  status: 'failed',
  error,
  waited,
});

/** Whether a value is a promise, or behaves like one. */
export const isPromiseLike = <Value>(
  value: Value | PromiseLike<Value>,
): value is PromiseLike<Value> =>
  typeof (value as PromiseLike<Value> | null)?.then === 'function';

/** An outcome as a promise, for a caller owed one. */
export const toPromise = <Value>(outcome: Outcome<Value>): Promise<Value> => {
  switch (outcome.status) {
    case 'ready':
      return Promise.resolve(outcome.value);
    case 'pending':
      return outcome.promise;
    case 'failed':
      // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- Whatever the work threw is passed on as it is.
      return Promise.reject(outcome.error);
  }
};

/** Does nothing. For a rejection that is handled elsewhere. */
export const ignore = (): void => {};

/**
 * Replace a node's pending outcome with how it turned out, so whoever
 * asks afterwards finds out at once.
 */
export const settle = <Value>(node: { outcome: Outcome<Value> }): void => {
  if (node.outcome.status !== 'pending') return;

  // Handling the rejection here keeps it from being reported as
  // unhandled. Whoever waits on the promise still receives it.
  node.outcome.promise.then(
    (value) => {
      node.outcome = ready(value, true);
    },
    (error: unknown) => {
      node.outcome = failed(error, true);
    },
  );
};
