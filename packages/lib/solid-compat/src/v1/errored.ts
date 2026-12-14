import {
  createComponent,
  ErrorBoundary,
  type Accessor,
  type JSX,
} from 'solid-js';

/** Props for {@link Errored}. */
export interface ErroredProps {
  /**
   * Rendered in place of the subtree once it throws. The callback form
   * receives an accessor for the error and a function that clears it and
   * renders the subtree again.
   */
  fallback:
    | JSX.Element
    | ((error: Accessor<unknown>, reset: () => void) => JSX.Element);

  /** The subtree to guard. */
  children: JSX.Element;
}

/**
 * Catches errors thrown inside its subtree and renders `fallback` in
 * their place. Solid 2's name and shape for an error boundary: the
 * fallback reads the error through an accessor.
 *
 * Reach for it wherever a throw is expected. On Solid 2 an error that
 * escapes every boundary halts all reactivity on the page.
 */
export const Errored = (props: ErroredProps): JSX.Element =>
  createComponent(ErrorBoundary, {
    fallback: (error: unknown, reset: () => void) => {
      const fallback = props.fallback;

      return typeof fallback === 'function'
        ? fallback(() => error, reset)
        : fallback;
    },
    get children() {
      return props.children;
    },
  });
