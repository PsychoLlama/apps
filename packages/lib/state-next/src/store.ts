import { createStore, type NoFn, type StoreSetter } from 'solid-js';
import { task, type Task } from '@lib/effects-next';
import { InvalidTargetError } from './errors';

declare const STORE: unique symbol;

/**
 * Read-only all the way down. Functions pass through untouched, and
 * arrays become read-only arrays of read-only items.
 */
type DeepReadonly<Value> = Value extends (...args: never[]) => unknown
  ? Value
  : Value extends readonly (infer Item)[]
    ? readonly DeepReadonly<Item>[]
    : Value extends object
      ? { readonly [Key in keyof Value]: DeepReadonly<Value[Key]> }
      : Value;

/**
 * A reactive object, read like any Solid store. A plan that produces one
 * is a target for `defineCommand` and `defineExtension`, which are the
 * only things that write it.
 */
export type Store<State extends object> = DeepReadonly<State> & {
  // Phantom. Recovers the writable shape for commits, and keeps
  // arbitrary objects from passing as stores.
  readonly [STORE]: State;
};

/**
 * A store as a commit sees it: the store, and its setter. The setter
 * takes a function that changes a draft of the state in place:
 * `write((state) => { state.count += 1; })`.
 *
 * Solid applies a write at the next flush, so the store still reads the
 * old state after a write. The draft is where a write made earlier in
 * the same event can be seen.
 */
export type WritableStore<State extends object> = readonly [
  store: Store<State>,
  write: StoreSetter<State>,
];

// The setter of each live store, by the store everyone else is given.
// Only commits recover it.
const setters = new WeakMap<object, unknown>();

/**
 * Define a store. `init` runs when the plan is first held, and seeds the
 * state from whatever the step before produced. Each live plan owns one
 * store, and the state ends with it.
 */
export const defineStore = <State extends object, Input = void>(
  init: (input: Input) => State,
): Task<Input, Store<State>, 'sync'> =>
  // Only the types need vouching: a generic `State` might be a promise
  // as far as TypeScript knows.
  task((input: Input) => {
    const [store, write] = createStore(init(input) as NoFn<State>);
    setters.set(store, write);

    // Branded: only `defineStore` makes stores.
    return store as Store<State>;
  }) as Task<Input, Store<State>, 'sync'>;

/**
 * A store as a commit sees it, given the store a dependent step
 * receives.
 *
 * @internal
 */
export const writableStore = <State extends object>(
  store: Store<State>,
): WritableStore<State> => {
  const write = setters.get(store);
  if (!write) throw new InvalidTargetError('store');

  // Filed under its own store, so the types match.
  return [store, write as StoreSetter<State>];
};
