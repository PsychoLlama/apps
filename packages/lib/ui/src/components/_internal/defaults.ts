import { merge } from 'solid-js';

/** Every key any member of the union `P` declares. */
type KeyOf<P> = P extends unknown ? keyof P : never;

/** What `P` accepts under `K`, across every member of the union. */
type ValueOf<P, K extends PropertyKey> = P extends unknown
  ? K extends keyof P
    ? P[K]
    : never
  : never;

/** Fallbacks for a subset of `P`'s keys, each assignable to its prop. */
type DefaultsFor<P, D> = { [K in keyof D]: ValueOf<P, K> } & {
  [K in Exclude<keyof D, KeyOf<P>>]: never;
};

/**
 * `P` with the keys of `D` filled in, member by member when `P` is a
 * union.
 */
export type WithDefaults<P, D> = P extends unknown
  ? Omit<P, keyof D> & {
      [K in keyof D]-?: K extends keyof P ? Exclude<P[K], undefined> : D[K];
    }
  : never;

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
      get: (): unknown => {
        const passed = (props as Record<string, unknown>)[key];

        // Only `undefined` falls back. `null` is a value someone passed.
        return passed === undefined
          ? (fallbacks as Record<string, unknown>)[key]
          : passed;
      },
    });
  }

  const merged: unknown = merge(props, overlay);
  return merged as WithDefaults<P, D>;
};
