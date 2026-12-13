/**
 * Why a value never arrived: every hold was released before the work
 * that would have produced it began.
 *
 * Whoever let go is no longer waiting, so this is rarely seen. It is what
 * a promise taken before the release rejects with.
 */
export class ReleasedError extends Error {
  override readonly name = 'ReleasedError';

  constructor() {
    super('Released before its value was produced.');
  }
}

/**
 * A teardown threw or rejected. Something did not close properly, and
 * what it was managing may be left in a bad state. The original failure
 * is the `cause`.
 */
export class TeardownError extends Error {
  override readonly name = 'TeardownError';

  constructor(cause: unknown) {
    super('A teardown failed.', { cause });
  }
}
