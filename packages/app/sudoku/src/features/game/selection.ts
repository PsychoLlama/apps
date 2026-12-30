import { defineCell, defineCommand } from '@lib/state';
import type { SquareView } from './game';

/**
 * What the player picked: a square on the board, by position, to put
 * digits in, or a digit on the keypad to put in squares.
 */
export type Selection =
  { kind: 'square'; index: number } | { kind: 'digit'; digit: number };

/** The current selection. `undefined` until the player picks something. */
export const $selection = defineCell<Selection | undefined>(() => undefined);

/** The player picked a square, by position. */
export const $squareSelected = defineCommand(
  [$selection],
  ([, write]) =>
    (index: number) => {
      write({ kind: 'square', index });
    },
);

/** The player picked a digit on the keypad. */
export const $digitSelected = defineCommand(
  [$selection],
  ([, write]) =>
    (digit: number) => {
      write({ kind: 'digit', digit });
    },
);

/** The player put down what they'd picked. */
export const $selectionCleared = defineCommand(
  [$selection],
  ([, write]) =>
    () => {
      write(undefined);
    },
);

/**
 * The digit to highlight everywhere: the one picked, or the one in the
 * square picked. `undefined` when that square is empty, or nothing is
 * picked.
 */
export const selectedDigitOf = (
  selection: Selection | undefined,
  squares: readonly SquareView[],
): number | undefined => {
  if (!selection) return undefined;
  return selection.kind === 'digit'
    ? selection.digit
    : squares[selection.index].digit;
};
