import {
  createMemo,
  createRenderEffect,
  onCleanup,
  useContext,
  type Accessor,
  type MemoOptions,
} from 'solid-js';
import type { Plan } from '../plan';
import type { Node } from '../request';
import { release, request } from './controller';
import { ErrorHierarchy } from './error-boundary';
import { noop } from './noop';
import { ControllerContext } from './root';

/**
 * A memo that requests a plan for a component, and reads what it
 * produces.
 *
 * The plan is requested when the memo computes, and released when it is
 * disposed with the component. What the memo returns is Solid's to
 * deliver. A value is read, a promise is waited for, and a failure
 * reaches the nearest error boundary, whether or not the component reads
 * the value.
 *
 * `options` are the memo's, and decide where and when it computes.
 */
export const createPlanMemo = <Value extends Read, Read = Value>(
  plan: Plan<void, Value>,
  options?: MemoOptions<Read>,
): Accessor<Read> => {
  const controller = useContext(ControllerContext);
  const errorHierarchy = useContext(ErrorHierarchy);

  /** What the latest run requested, until it is released. */
  let requested: { readonly node: Node<Value> } | undefined;

  const releaseRequested = (): void => {
    if (!requested) return;

    const { node } = requested;
    requested = undefined;
    release(controller, node, errorHierarchy);
  };

  const value = createMemo<Read>((): Read | PromiseLike<Read> => {
    // The memo computes again only to try again: an error boundary's
    // reset. Solid runs the new attempt before it cleans up the old
    // one, so the old node is released here first. Otherwise the new
    // attempt would find the node that failed, still held, and fail
    // the same way.
    releaseRequested();

    const mine = { node: request(controller, plan) };
    requested = mine;
    onCleanup(() => {
      if (requested === mine) releaseRequested();
    });

    const { outcome } = mine.node;
    switch (outcome.status) {
      case 'ready':
        return outcome.value;
      case 'pending':
        return outcome.promise;
      case 'failed':
        throw outcome.error;
    }
  }, options);

  // The memo computes at once, but Solid keeps what it throws for
  // whoever reads it, and an error boundary catches only what is read
  // while rendering beneath it. A component that only holds the plan
  // reads nothing, so this reads for it, as its JSX would have.
  createRenderEffect(value, noop);

  return value;
};
