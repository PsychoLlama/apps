/**
 * The Solid 2 half of `@lib/solid-compat/router`, selected by the
 * `solid2` export condition. Router 2 links with plain anchors, so there
 * is little here: the names `../v1/router.tsx` stands in for.
 */

// Router 2 types the attributes it reads (`replace`, `noscroll`,
// `state`) onto `<a>`.
/// <reference types="@solidjs/router" />

import type { JSX } from '@solidjs/web';

/** An anchor's attributes, with the ones the router reads. */
export interface RouterLinkProps extends JSX.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Where the link goes. */
  href: string;
}

/**
 * A link the router handles: an in-app navigation instead of a page
 * load. A plain `<a>`, which the router picks up by delegation.
 */
export const RouterLink = (props: RouterLinkProps): JSX.Element => (
  // `@lib/ui`'s links are built on this one, so there is no primitive
  // below it to reach for.
  // eslint-disable-next-line custom/require-ui-primitives
  <a {...props} />
);

/** Props for {@link StandaloneRouter}. */
export interface StandaloneRouterProps {
  /** What to render inside the router. */
  children: JSX.Element;
}

/**
 * Renders its children alone. Router 2's links are plain anchors and
 * need no router above them: this exists for the Solid 1 half, whose
 * links do.
 */
export const StandaloneRouter = (props: StandaloneRouterProps): JSX.Element => (
  <>{props.children}</>
);
