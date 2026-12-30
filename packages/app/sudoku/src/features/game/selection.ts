import { defineCell, defineCommand } from '@lib/state';
import { SAMPLE_SELECTED, type BoardCell } from './board/sample';

/**
 * What the player last picked: a square on the board, by position, or a
 * digit on the keypad.
 */
export type Selection =
  { kind: 'square'; index: number } | { kind: 'digit'; digit: number };

/** The current selection. Starts on the sample game's square. */
export const $selection = defineCell<Selection>(() => ({
  kind: 'square',
  index: SAMPLE_SELECTED,
}));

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

/**
 * The digit to highlight everywhere: the one picked, or the one in the
 * square picked. `undefined` when that square is empty.
 */
export const selectedDigitOf = (
  selection: Selection,
  cells: readonly BoardCell[],
): number | undefined =>
  selection.kind === 'digit' ? selection.digit : cells[selection.index]?.digit;
