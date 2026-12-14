import {
  createContext,
  createRenderEffect,
  Errored,
  getOwner,
  isDisposed,
  runWithOwner,
  useContext,
  type Accessor,
  type Owner,
  type ParentProps,
} from 'solid-js';
import { isServer, type JSX } from '@solidjs/web';
import { noop } from './noop';

/**
 * The error boundaries above a component, outermost first. Each is the
 * owner of what the boundary renders, so an error raised under it is the
 * boundary's to catch. `<EffectsRoot>` provides the first.
 */
export const ErrorHierarchy = createContext<readonly Owner[]>([]);

/**
 * Add the owner it is rendered under to the hierarchy, for everything
 * beneath. Render it directly inside whatever catches the errors.
 */
export const ErrorScope = (props: ParentProps): JSX.Element => {
  const above = useContext(ErrorHierarchy);
  const owner = getOwner();

  return (
    <ErrorHierarchy value={owner ? [...above, owner] : above}>
      {props.children}
    </ErrorHierarchy>
  );
};

/**
 * Throw a failure into the nearest error boundary that is still mounted.
 * Returns whether there was one. There is none once the whole root has
 * gone.
 *
 * This is for a failure that happens outside any component, such as a
 * teardown that fails after its component has gone. Solid takes an
 * error to a boundary when it is thrown while rendering beneath it, so
 * the failure is thrown from a render effect made under the boundary.
 *
 * Call once Solid has finished disposing whatever it was disposing. An
 * error boundary in the middle of being removed still reads as mounted.
 */
export const throwInto = (
  hierarchy: readonly Owner[],
  error: unknown,
): boolean => {
  const nearest = hierarchy.findLast((owner) => !isDisposed(owner));
  if (!nearest) return false;

  // Thrown once. The boundary's reset runs this again to see whether
  // the failure is over, and it is: the teardown will not run twice.
  let thrown = false;

  runWithOwner(nearest, () => {
    createRenderEffect(() => {
      if (thrown) return;
      thrown = true;
      throw error;
    }, noop);
  });

  return true;
};

export type ErrorBoundaryProps = ParentProps<{
  /**
   * What to render in place of the children once something beneath has
   * failed. Given the error, and a way to try the children again.
   */
  fallback: (error: Accessor<unknown>, reset: () => void) => JSX.Element;
}>;

/**
 * A fallback that throws what the boundary caught, so the error carries
 * on past it.
 */
const rethrow = (error: Accessor<unknown>): never => {
  throw error();
};

/**
 * Use in place of Solid's `<Errored>`. It catches the same errors, and
 * also a teardown that fails after the component holding it has gone,
 * which reaches the nearest error boundary still mounted, and no
 * further.
 *
 * A prerender never shows the fallback. An error caught there fails the
 * render instead, so a build cannot pass and ship a page of fallback.
 */
export const ErrorBoundary = (props: ErrorBoundaryProps): JSX.Element => (
  // The boundary stays in a prerender, throwing from its fallback, so
  // the tree has the same shape there as in the browser.
  <Errored fallback={isServer ? rethrow : props.fallback}>
    <ErrorScope>{props.children}</ErrorScope>
  </Errored>
);
