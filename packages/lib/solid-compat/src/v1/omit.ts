import { splitProps } from 'solid-js';

/** `T` without the keys in `K`, member by member when `T` is a union. */
type Omitted<T, K extends readonly (keyof T)[]> = {
  [P in keyof T as Exclude<P, K[number]>]: T[P];
};

/**
 * Reactive view of `props` with the listed keys hidden, for spreading
 * what a component doesn't consume onto its host element. Read the
 * consumed keys straight off `props`.
 *
 * Stands in for Solid 2's `omit`, which replaces `splitProps`. Delete
 * once `@lib/ui` is on Solid 2.
 */
export const omit = <
  T extends Record<never, unknown>,
  const K extends readonly (keyof T)[],
>(
  props: T,
  ...keys: K
): Omitted<T, K> => {
  const [, rest] = splitProps(props, keys);
  return rest;
};
