import { firstOf, only, sizeOf } from '../digit-set';
import { BOXES, COLUMNS, DIGITS, ROWS, SQUARES, type House } from '../grid';
import type { Technique } from '../step';
import type { Finder } from './technique';

/** A digit with one square left for it in a house. */
const findHiddenSingle =
  (technique: Technique, houses: readonly House[]): Finder =>
  ({ candidates }) => {
    for (const house of houses) {
      for (const digit of DIGITS) {
        let found: number | undefined;
        let count = 0;
        for (const square of house.squares) {
          if ((candidates[square] & only(digit)) === 0) continue;
          found = square;
          count += 1;
          if (count > 1) break;
        }

        if (found !== undefined && count === 1) {
          return { kind: 'placement', technique, square: found, digit, house };
        }
      }
    }
  };

/** A digit with one square left for it in a box. The easiest to spot. */
export const findHiddenSingleInBox = findHiddenSingle(
  'hidden-single-box',
  BOXES,
);

/** A digit with one square left for it in a row or column. */
export const findHiddenSingleInLine = findHiddenSingle('hidden-single-line', [
  ...ROWS,
  ...COLUMNS,
]);

/** A square with one digit left. */
export const findNakedSingle: Finder = ({ candidates }) => {
  for (const square of SQUARES) {
    if (sizeOf(candidates[square]) !== 1) continue;
    const digit = firstOf(candidates[square]);
    return { kind: 'placement', technique: 'naked-single', square, digit };
  }
};
