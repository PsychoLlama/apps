import { mergeProps } from 'solid-js';

import type { DefaultsFor, WithDefaults } from '../defaults-types.ts';

/**
 * Reactive view of `props` where each key in `fallbacks` reads its
 * fallback whenever the prop is `undefined` — absent, or passed
 * explicitly, as a wrapper forwarding its own optional prop does.
 *
 * Solid 2's `merge` lets an explicit `undefined` override, so components
 * call this instead of merging defaults by hand. It keeps Solid 1's
 * skip-`undefined` contract in one place for the migration to swap out.
 */
export const defaults = <P extends object, const D extends DefaultsFor<P, D>>(
  props: P,
  fallbacks: D,
): WithDefaults<P, D> => {
  const merged: unknown = mergeProps(fallbacks, props);
  return merged as WithDefaults<P, D>;
};
