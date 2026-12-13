import {
  createContext,
  createMemo,
  createRoot,
  createSignal,
  Errored,
  getOwner,
  isDisposed,
  useContext,
  type Accessor,
  type Owner,
  type ParentProps,
} from 'solid-js';
import type { JSX } from '@solidjs/web';

/**
 * A way to throw a failure into an error boundary from outside it.
 *
 * Solid delivers an error to a boundary only when something under that
 * boundary reads it. A teardown fails after the component that held it
 * has gone, so nothing is left to do the reading. An error boundary
 * keeps a reader of its own for that, and this is the way to reach it.
 */
export interface ErrorBoundaryHandle {
  /** The error boundary above this one. The root's has none. */
  readonly parent: ErrorBoundaryHandle | undefined;

  /**
   * A scope that lasts as long as the error boundary's component. The
   * boundary is mounted until this is disposed.
   */
  readonly scope: Owner | null;

  /** Make the error boundary's own reader throw `error`. */
  readonly show: (error: unknown) => void;
}

/**
 * The nearest error boundary. `<EffectsRoot>` provides the outermost, so
 * there is always one where a plan can be read.
 */
export const ErrorBoundaryContext = createContext<ErrorBoundaryHandle | null>(
  null,
);

/**
 * Throw a failure into the nearest error boundary that is still mounted,
 * starting from `handle` and going outwards. Returns whether one took
 * it. None does once the whole root has gone.
 *
 * Call once Solid has finished disposing whatever it was disposing. An
 * error boundary in the middle of being removed still reads as mounted.
 */
export const throwInto = (
  handle: ErrorBoundaryHandle | null | undefined,
  error: unknown,
): boolean => {
  for (let nearest = handle; nearest; nearest = nearest.parent) {
    if (nearest.scope && !isDisposed(nearest.scope)) {
      nearest.show(error);
      return true;
    }
  }

  return false;
};

/** What a component needs to be an error boundary. */
interface ErrorBoundaryParts {
  /** The handle, to provide to everything beneath. */
  readonly handle: ErrorBoundaryHandle;

  /**
   * Reads as nothing, and throws a failure that has been thrown in.
   * Read it where the failure should surface.
   */
  readonly thrown: Accessor<undefined>;
}

/**
 * Make the parts of an error boundary under the nearest one. Call from
 * a component.
 */
export const createErrorBoundaryParts = (): ErrorBoundaryParts => {
  // The failure waiting to be thrown. Kept beside the signal, not in
  // it: once thrown it belongs to whatever caught it, and is forgotten
  // here, so that trying the children again does not throw it again.
  let waiting: { error: unknown } | undefined;
  const [arrivals, setArrivals] = createSignal(0);

  const thrown = createMemo(() => {
    arrivals();

    const failed = waiting;
    waiting = undefined;
    if (failed) throw failed.error;

    return undefined;
  });

  return {
    handle: {
      parent: useContext(ErrorBoundaryContext) ?? undefined,
      scope: createRoot(() => getOwner()),
      show: (error) => {
        waiting = { error };
        setArrivals((count) => count + 1);
      },
    },
    thrown,
  };
};

export type ErrorBoundaryProps = ParentProps<{
  /**
   * What to render in place of the children once something beneath has
   * failed. Given the error, and a way to try the children again.
   */
  fallback: (error: Accessor<unknown>, reset: () => void) => JSX.Element;
}>;

/**
 * Use in place of Solid's `<Errored>`. It catches the same errors, and
 * also a teardown that fails after the component holding it has gone,
 * which `<Errored>` cannot receive.
 *
 * Such a failure reaches the nearest error boundary still mounted, and
 * no further.
 */
export const ErrorBoundary = (props: ErrorBoundaryProps): JSX.Element => {
  const { handle, thrown } = createErrorBoundaryParts();

  return (
    <Errored fallback={props.fallback}>
      <ErrorBoundaryContext value={handle}>
        {thrown()}
        {props.children}
      </ErrorBoundaryContext>
    </Errored>
  );
};
