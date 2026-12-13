import {
  createMemo,
  onCleanup,
  useContext,
  type Accessor,
  type MemoOptions,
} from 'solid-js';
import type { Plan } from '../plan';
import { unwrap, type Unwrapped } from '../reactive';
import type { Node } from '../request';
import { release, request } from './controller';
import { ErrorHierarchy } from './error-boundary';
import { ControllerContext } from './root';

/**
 * A memo that requests a plan for a component, and reads what it
 * produces.
 *
 * The plan is requested when the memo computes, and released when it is
 * disposed with the component. What the memo returns is Solid's to
 * deliver. A value is read, a promise is waited for, and a failure is
 * thrown to whoever reads it, and so reaches the error boundary nearest
 * the reader.
 *
 * Holding a plan is not reading it. A component that never reads the
 * value keeps the plan held and is not shown its failure, which is left
 * to the components that do read it.
 *
 * A plan that produces a reactive value is read through: the accessor
 * gives the value as it stands and follows its changes, so a component
 * never reads twice.
 *
 * `options` are the memo's, and decide where and when it computes.
 */
export const createPlanMemo = <Value extends Read, Read = Value>(
  plan: Plan<void, Value>,
  options?: MemoOptions<Read>,
): Accessor<Unwrapped<Read>> => {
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

  const produced = createMemo<Read>((): Read | PromiseLike<Read> => {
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

  // A reactive value is read here, by whatever reads the accessor, so
  // that reader is the one that follows it.
  return () => unwrap(produced());
};
