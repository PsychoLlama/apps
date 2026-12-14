import { action, useContext } from 'solid-js';
import type { Plan } from '../plan';
import { release, request } from './controller';
import { ErrorHierarchy } from './error-boundary';
import { ControllerContext } from './root';

/**
 * Get a function to call later, from an event handler, for a plan that
 * produces a function.
 *
 * Nothing is requested until the call. Each call requests the plan,
 * waits for it if it has to, calls what it produced, and releases the
 * plan once that has settled. So a call acts on what everything else
 * holding the plan sees at that moment, and never on something kept from
 * an earlier call.
 *
 * The call is one of Solid's actions. Its promise settles with what the
 * function returned, and rejects if the plan or the function failed.
 */
export const useAction = <Args extends unknown[], Result>(
  plan: Plan<void, (...args: Args) => Result>,
): ((...args: Args) => Promise<Awaited<Result>>) => {
  const controller = useContext(ControllerContext);
  const errorHierarchy = useContext(ErrorHierarchy);

  return action(function* (
    ...args: Args
  ): Generator<unknown, Awaited<Result>, unknown> {
    const node = request(controller, plan);

    try {
      const { outcome } = node;
      if (outcome.status === 'failed') throw outcome.error;

      // `yield` is how one of Solid's actions waits.
      const run =
        outcome.status === 'ready'
          ? outcome.value
          : ((yield outcome.promise) as (...args: Args) => Result);

      return (yield run(...args)) as Awaited<Result>;
    } finally {
      release(controller, node, errorHierarchy);
    }
  });
};
