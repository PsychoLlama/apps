// Router 2 types the attributes it reads (`replace`, `noscroll`,
// `state`) onto `<a>`.
/// <reference types="@solidjs/router" />

import type { JSX } from '@solidjs/web';

/** Schemes that run script when followed. */
const SCRIPT_PROTOCOLS = new Set(['javascript:', 'data:', 'vbscript:']);

/**
 * An anchor's attributes, with the ones the router reads. The router
 * handles same-origin `http(s)` links and leaves the others to the
 * browser, along with any link carrying `target`, `download`, or
 * `rel="external"`.
 */
export interface AnchorProps extends JSX.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Where the link goes. One that would run script is dropped. */
  href: string;
}

/**
 * The `href` to render for a link: what was passed, unless following it
 * would run script, in which case nothing.
 *
 * Parsed as a browser would, so a scheme hidden behind whitespace or
 * mixed case is still caught.
 */
export const resolveHref = (href: string): string | undefined => {
  try {
    const { protocol } = new URL(href, 'http://localhost');

    return SCRIPT_PROTOCOLS.has(protocol) ? undefined : href;
  } catch {
    // Not a URL at all, so not one that runs script.
    return href;
  }
};
