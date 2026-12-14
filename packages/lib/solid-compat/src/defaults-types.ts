// The types of `defaults`, shared by the Solid 1 and Solid 2 halves.

/** Every key any member of the union `P` declares. */
type KeyOf<P> = P extends unknown ? keyof P : never;

/** What `P` accepts under `K`, across every member of the union. */
type ValueOf<P, K extends PropertyKey> = P extends unknown
  ? K extends keyof P
    ? P[K]
    : never
  : never;

/** Fallbacks for a subset of `P`'s keys, each assignable to its prop. */
export type DefaultsFor<P, D> = { [K in keyof D]: ValueOf<P, K> } & {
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
