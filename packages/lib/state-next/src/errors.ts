/**
 * Something was handed to a commit as a target, and it is not a cell or
 * store this library made. Only `createCell`, `defineCell`, and
 * `defineStore` make targets.
 */
export class NotATargetError extends Error {
  override readonly name = 'NotATargetError';

  constructor(kind: 'cell' | 'store') {
    super(`Not a ${kind}.`);
  }
}

/**
 * A commit tried to subscribe to a publisher that is not a live topic:
 * either it never was one, or its plan has been released and its channel
 * closed.
 */
export class NotATopicError extends Error {
  override readonly name = 'NotATopicError';

  constructor() {
    super('Not a live topic.');
  }
}
