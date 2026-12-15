/**
 * The Solid 1 half of `#effects`: a live value as Solid 1 and
 * `@lib/effects` model one. `../v2/live.ts` is the other half.
 */

import { createSignal } from 'solid-js';
import { reactive, type Reactive } from '@lib/effects';

/** A value that changes on its own, as a plan step hands it on. */
export type Live<Value> = Reactive<Value>;

/** A value to read and replace, starting from `initial`. */
export const createValue = <Value>(
  initial: Value,
): [read: () => Value, write: (value: Value) => void] => {
  const [read, write] = createSignal(initial);

  return [read, (value) => write(() => value)];
};

/**
 * Hand a plan a value that changes on its own. `read` gives it as it
 * stands, and `stop` runs once nothing holds it any longer.
 */
export const live = <Value>(read: () => Value, stop: () => void): Live<Value> =>
  reactive(read, stop);
