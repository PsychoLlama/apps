import { candidatesAmong } from '../board';
import { only } from '../digit-set';
import {
  BOXES,
  boxOf,
  COLUMNS,
  columnOf,
  DIGITS,
  ROWS,
  rowOf,
  type House,
} from '../grid';
import type { Technique } from '../step';
import type { Finder } from './technique';

/** How to find the other house a set of squares might share. */
interface Crossing {
  /** The houses to look for. */
  houses: readonly House[];

  /** Which of them a square is in. */
  indexOf: (square: number) => number;
}

/**
 * A digit whose squares in one house all sit in another one too. It has
 * to land on one of them, so the rest of the other house can't have it.
 */
const findIntersection =
  (
    technique: Technique,
    houses: readonly House[],
    crossings: readonly Crossing[],
  ): Finder =>
  (board) => {
    for (const house of houses) {
      for (const digit of DIGITS) {
        const squares = house.squares.filter(
          (square) => (board.candidates[square] & only(digit)) !== 0,
        );

        // Two houses only ever share three squares.
        if (squares.length < 2 || squares.length > 3) continue;

        for (const { houses: others, indexOf } of crossings) {
          const other = others[indexOf(squares[0])];
          if (!squares.every((square) => indexOf(square) === other.index)) {
            continue;
          }

          const eliminated = candidatesAmong(
            board,
            other.squares.filter((square) => !squares.includes(square)),
            only(digit),
          );
          if (eliminated.length === 0) continue;

          return {
            kind: 'elimination',
            technique,
            squares,
            digits: [digit],
            houses: [house, other],
            eliminated,
          };
        }
      }
    }
  };

/** A digit confined to one line of a box, so it's off the rest of the line. */
export const findPointing = findIntersection('pointing', BOXES, [
  { houses: ROWS, indexOf: rowOf },
  { houses: COLUMNS, indexOf: columnOf },
]);

/** A digit confined to one box of a line, so it's off the rest of the box. */
export const findClaiming = findIntersection(
  'claiming',
  [...ROWS, ...COLUMNS],
  [{ houses: BOXES, indexOf: boxOf }],
);
