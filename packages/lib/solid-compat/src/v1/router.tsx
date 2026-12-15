/**
 * The Solid 1 half of `@lib/solid-compat/router`: router 2's way of
 * linking, on top of router 1.
 *
 * Router 2 has no link component. A link is a plain `<a>`, the router
 * picks up clicks on it by delegation, and what used to be props of
 * `<A>` are lowercase attributes. Router 1 needs its `<A>` and a router
 * around it, so both are wrapped here under one interface.
 */

import { A, Route, StaticRouter } from '@solidjs/router';
import type { JSX } from 'solid-js';
import { omit } from './omit.ts';

/** An anchor's attributes, with the ones the router reads. */
export interface RouterLinkProps extends Omit<
  JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
  'state'
> {
  /** Where the link goes. */
  href: string;

  /** Replace the current history entry instead of pushing a new one. */
  replace?: boolean;

  /** Keep the scroll position after navigating. */
  noscroll?: boolean;

  /** History state to push with the navigation, as JSON. */
  state?: string;
}

/**
 * A link the router handles: an in-app navigation instead of a page
 * load. On Solid 2 it is a plain `<a>`.
 */
export const RouterLink = (props: RouterLinkProps): JSX.Element => {
  const rest = omit(props, 'noscroll', 'state');
  const state = (): unknown =>
    props.state === undefined ? undefined : JSON.parse(props.state);

  return <A {...rest} noScroll={props.noscroll} state={state()} />;
};

/** Props for {@link StandaloneRouter}. */
export interface StandaloneRouterProps {
  /** What to render inside the router. */
  children: JSX.Element;
}

/**
 * A router with one page and nowhere to go, for rendering links outside
 * an app: in tests and gallery listings. Safe to render on the server.
 *
 * Router 1's links throw without a router above them. Router 2's are
 * plain anchors and need none, so there this renders its children alone.
 */
export const StandaloneRouter = (props: StandaloneRouterProps): JSX.Element => (
  <StaticRouter url="/">
    <Route path="*" component={() => <>{props.children}</>} />
  </StaticRouter>
);
