// Router 2 types the attributes it reads (`replace`, `noscroll`,
// `state`) onto `<a>`.
/// <reference types="@solidjs/router" />

import type { JSX } from '@solidjs/web';

/**
 * Schemes the router can't resolve, so they render a native `<a>` by
 * default. An explicit allow-list, not a "has a scheme" test: that keeps
 * script-executing schemes (`javascript:`, `data:`) off the native path
 * entirely. Absolute `http(s)` URLs are intentionally excluded too — the
 * router handles them, and same-origin ones should stay client-routed.
 */
const NATIVE_SCHEME_PATTERN = /^(mailto|tel|sms|blob):/i;

/** Schemes that run script when followed. */
const SCRIPT_PROTOCOLS = new Set(['javascript:', 'data:', 'vbscript:']);

/** An anchor's attributes, with the ones the router reads. */
export interface AnchorProps extends JSX.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Where the link goes. */
  href: string;
}

/** Shared opt-in for anchor components that link through the router. */
export interface NativeProps {
  /**
   * Render a native `<a>` the router leaves alone, so following it is an
   * ordinary page load. When omitted, inferred from `href`: `mailto:`,
   * `tel:`, `sms:`, and `blob:` default to native; everything else
   * (including `http(s)` URLs) defaults to the router link. Set
   * explicitly to override. A native link carries `rel="external"`,
   * beside any `rel` passed.
   */
  native?: boolean;
}

export const nativePropKeys = ['native'] as const;

/**
 * Decide whether a link should render a native `<a>`. Honors an explicit
 * `native`, otherwise infers it from the `href` scheme.
 */
export const resolveNative = (
  native: boolean | undefined,
  href: string | undefined,
): boolean => native ?? NATIVE_SCHEME_PATTERN.test(href ?? '');

/**
 * The `rel` for a link: what was passed, plus `external` on a native
 * one. Router 2 picks up clicks on every same-origin anchor, and
 * `rel="external"` is how an anchor opts out.
 */
export const resolveNativeRel = (
  native: boolean,
  rel: string | false | null | undefined,
): string | undefined => {
  // Solid 2 also takes `false` for "no attribute".
  const given = rel || undefined;
  if (!native) return given;

  const tokens = given?.split(/\s+/).filter(Boolean) ?? [];

  return tokens.includes('external')
    ? given
    : [...tokens, 'external'].join(' ');
};

/**
 * The `href` for a router link: what was passed, unless following it
 * would run script, in which case nothing. A native link asked for by
 * name is the caller's to vouch for and is not checked.
 *
 * Parsed as a browser would, so a scheme hidden behind whitespace or
 * mixed case is still caught.
 */
export const resolveRouterHref = (href: string): string | undefined => {
  try {
    const { protocol } = new URL(href, 'http://localhost');

    return SCRIPT_PROTOCOLS.has(protocol) ? undefined : href;
  } catch {
    // Not a URL at all, so not one that runs script.
    return href;
  }
};
