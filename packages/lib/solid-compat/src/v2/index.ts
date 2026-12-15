/**
 * The Solid 2 half of `@lib/solid-compat`, selected by the `solid2`
 * export condition: Solid 2's own APIs, under the names `../v1` stands
 * in for.
 */
import { merge } from 'solid-js';
import type { DefaultsFor, WithDefaults } from '../defaults-types.ts';

export {
  createContext,
  createEffect,
  Errored,
  For,
  isStatic,
  merge,
  NoHydration,
  omit,
  onSettled,
  type Context,
  type DynamicOptions,
  type EffectOptions,
} from 'solid-js';
export { dynamic, isServer } from '@solidjs/web';
export type { ComponentProps, JSX, ValidComponent } from '@solidjs/web';
export type { WithDefaults } from '../defaults-types.ts';

/**
 * Run `fn`. Solid 2 holds every write until its next flush, so there is
 * nothing to batch: this exists for the Solid 1 half, which has to.
 */
export const batch = <Result>(fn: () => Result): Result => fn();

/**
 * Reactive view of `props` where each key in `fallbacks` reads its
 * fallback whenever the prop is `undefined`: absent, or passed
 * explicitly, as a wrapper forwarding its own optional prop does.
 *
 * Solid 2's `merge` lets an explicit `undefined` override, so the
 * fallbacks are getters laid over the props.
 */
export const defaults = <P extends object, const D extends DefaultsFor<P, D>>(
  props: P,
  fallbacks: D,
): WithDefaults<P, D> => {
  const overlay = {};
  for (const key of Object.keys(fallbacks)) {
    Object.defineProperty(overlay, key, {
      enumerable: true,
      get: (): unknown =>
        (props as Record<string, unknown>)[key] ??
        (fallbacks as Record<string, unknown>)[key],
    });
  }

  const merged: unknown = merge(props, overlay);
  return merged as WithDefaults<P, D>;
};
