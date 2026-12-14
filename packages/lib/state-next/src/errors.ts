/**
 * Something was handed to a commit as a target, and it is not a cell or
 * store this library made. Only `createCell`, `defineCell`, and
 * `defineStore` make targets.
 */
export class InvalidTargetError extends Error {
  override readonly name = 'InvalidTargetError';

  constructor(kind: 'cell' | 'store') {
    super(`Not a ${kind}.`);
  }
}

/**
 * A commit tried to subscribe to a publisher that is not a live topic:
 * either it never was one, or its plan has been released and its channel
 * closed.
 */
export class InvalidTopicError extends Error {
  override readonly name = 'InvalidTopicError';

  constructor() {
    super('Not a live topic.');
  }
}
