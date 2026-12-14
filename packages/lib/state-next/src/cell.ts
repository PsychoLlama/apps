import { createSignal, type NoFn, type Setter } from 'solid-js';
import { reactive, task, type Reactive, type Task } from '@lib/effects-next';
import { InvalidTargetError } from './errors';

declare const CELL: unique symbol;

/**
 * One reactive value, for state that is not an object. A plan that
 * produces a cell is a target for `defineCommand` and `defineExtension`.
 *
 * A cell is a reactive value of `@lib/effects-next`, so nobody handles
 * it directly: a component reads the value through the hooks, and a step
 * that depends on it, or a test, is given its accessor.
 */
export type Cell<Value> = Reactive<Value> & {
  // Phantom. Keeps arbitrary reactive values from passing as cells.
  readonly [CELL]: Value;
};

/**
 * A cell as a commit sees it: its accessor, and its setter.
 *
 * Solid applies a write at the next flush, so the accessor still reads
 * the old value after a write. To build on a write made earlier in the
 * same event, use the setter's updater form: `write((value) => …)`.
 */
export type WritableCell<Value> = readonly [
  read: () => Value,
  write: Setter<Value>,
];

// The setter of each live cell, by the accessor everyone else is given.
// Only commits recover it.
const setters = new WeakMap<() => unknown, unknown>();

/**
 * Make a cell inside a task that owns its state, such as one that also
 * restores it from storage or follows a channel. Return the cell from
 * the task, through `withTeardown` if there is something to stop, and
 * the plan becomes a target. The setter stays with the task.
 *
 * The value cannot be a function. Solid would take one for a derivation.
 */
export const createCell = <Value>(
  initial: Value,
): [cell: Cell<Value>, write: Setter<Value>] => {
  const [read, write] = createSignal<Value>(initial as NoFn<Value>);

  // eslint-disable-next-line solid/reactivity -- Filed whole, never read here.
  setters.set(read, write);

  // Branded: only `createCell` makes cells.
  return [reactive(read) as Cell<Value>, write];
};

/**
 * Define a cell. `init` runs when the plan is first held, and seeds the
 * value from whatever the step before produced. Each live plan owns one
 * cell, and the value ends with it.
 */
export const defineCell = <Value, Input = void>(
  init: (input: Input) => Value,
): Task<Input, Cell<Value>, 'sync'> =>
  task((input: Input) => createCell(init(input))[0]);

/**
 * A cell as a commit sees it, given the accessor a dependent step
 * receives.
 *
 * @internal
 */
export const writableCell = <Value>(read: () => Value): WritableCell<Value> => {
  const write = setters.get(read);
  if (!write) throw new InvalidTargetError('cell');

  // Filed under its own accessor, so the types match.
  return [read, write as Setter<Value>];
};
