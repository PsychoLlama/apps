/**
 * The Solid 2 half of `#effects`, selected by the `solid2` condition: a
 * live value as Solid 2 and `@lib/effects-next` model one.
 * `../v1/live.ts` is the other half.
 */

import { createSignal, type NoFn } from 'solid-js';
import {
  reactive,
  withTeardown,
  type Reactive,
  type WithTeardown,
} from '@lib/effects-next';

/** A value that changes on its own, as a plan step hands it on. */
export type Live<Value> = WithTeardown<Reactive<Value>, void>;

/** A value to read and replace, starting from `initial`. */
export const createValue = <Value>(
  initial: Value,
): [read: () => Value, write: (value: Value) => void] => {
  const [read, write] = createSignal<Value>(initial as NoFn<Value>);

  return [read, (value) => write(() => value)];
};

/**
 * Hand a plan a value that changes on its own. `read` gives it as it
 * stands, and `stop` runs once nothing holds it any longer.
 */
export const live = <Value>(read: () => Value, stop: () => void): Live<Value> =>
  withTeardown(reactive(read), stop);
