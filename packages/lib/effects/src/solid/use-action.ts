import { createSignal, useContext, type Accessor } from 'solid-js';
import type { Plan } from '../plan';
import { release, request } from './controller';
import { outsideReactivity } from './outside';
import { ErrorHierarchy, throwInto } from './error-boundary';
import { ControllerContext } from './root';

/**
 * What `useAction` gives a component: a function to call from an event
 * handler, and whether any call made through it is still under way.
 */
export type Action<Args extends unknown[]> = readonly [
  run: (...args: Args) => void,
  running: Accessor<boolean>,
];

/**
 * Get a function to call later, from an event handler, for a plan that
 * produces a function.
 *
 * Nothing is requested until the call. Each call requests the plan,
 * waits for it if it has to, calls what it produced, and releases the
 * plan once that has settled. So a call acts on what everything else
 * holding the plan sees at that moment, and never on something kept from
 * an earlier call. A plan that is ready is called at once, inside the
 * event that asked, which is what a browser API that wants a user
 * gesture needs.
 *
 * A call returns nothing. What it achieved is for the function to write
 * down, through commands, and a call that failed reaches the nearest
 * error boundary. To act once it is over, such as moving to another
 * page, pass the function what to do.
 *
 * `running` reads `true` from a call until it settles. Calls can
 * overlap: it stays `true` until the last of them has settled.
 */
export const useAction = <Args extends unknown[]>(
  plan: Plan<void, (...args: Args) => unknown>,
): Action<Args> => {
  const controller = useContext(ControllerContext);
  const errorHierarchy = useContext(ErrorHierarchy);
  const [running, setRunning] = createSignal(false);

  // Calls under way. They can overlap, so one settling is not all of
  // them settling.
  let calls = 0;

  // Runs up to its first `await` inside the caller's event, so a plan
  // that is ready is called before `run` returns.
  const call = async (args: Args): Promise<void> => {
    const node = request(controller, plan);

    try {
      const { outcome } = node;
      if (outcome.status === 'failed') throw outcome.error;

      const produced =
        outcome.status === 'ready' ? outcome.value : await outcome.promise;

      // The function is the graph's work, like a task: what it reads is
      // not the caller's to track, when the caller is an effect.
      await outsideReactivity(() => produced(...args));
    } finally {
      release(controller, node, errorHierarchy);
    }
  };

  const run = (...args: Args): void => {
    calls += 1;
    setRunning(true);

    // Nobody is given this promise. With no error boundary left to take
    // a failure, it rejects unhandled, which is an uncaught error.
    void call(args)
      .finally(() => {
        calls -= 1;
        setRunning(calls > 0);
      })
      .catch((error: unknown) => {
        if (!throwInto(errorHierarchy, error)) throw error;
      });
  };

  return [run, running];
};
