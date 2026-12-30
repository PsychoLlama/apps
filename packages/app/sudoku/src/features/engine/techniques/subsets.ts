import { candidatesAmong } from '../board';
import { ALL_DIGITS, digitsIn, only, sizeOf } from '../digit-set';
import { BOXES, COLUMNS, DIGITS, ROWS } from '../grid';
import type { Technique } from '../step';
import { combinations } from './combinations';
import type { Finder } from './technique';

const HOUSES = [...BOXES, ...ROWS, ...COLUMNS];

/**
 * As many squares as digits between them. Those digits are spoken for, so
 * the rest of the house can't have them.
 */
const findNakedSubset = (technique: Technique, size: number): Finder => {
  const picks = combinations(9, size);

  return (board) => {
    for (const house of HOUSES) {
      const open = house.squares.filter(
        (square) => board.candidates[square] !== 0,
      );

      for (const pick of picks) {
        if (pick[size - 1] >= open.length) continue;

        let digits = 0;
        for (const index of pick) digits |= board.candidates[open[index]];
        if (sizeOf(digits) !== size) continue;

        const squares = pick.map((index) => open[index]);
        const eliminated = candidatesAmong(
          board,
          open.filter((square) => !squares.includes(square)),
          digits,
        );
        if (eliminated.length === 0) continue;

        return {
          kind: 'elimination',
          technique,
          squares,
          digits: digitsIn(digits),
          houses: [house],
          eliminated,
        };
      }
    }
  };
};

/**
 * As many digits as squares left for them in a house. Those squares are
 * spoken for, so they can't have any other digit.
 */
const findHiddenSubset = (technique: Technique, size: number): Finder => {
  const picks = combinations(DIGITS.length, size).map((pick) =>
    pick.reduce((digits, index) => digits | only(DIGITS[index]), 0),
  );

  return (board) => {
    for (const house of HOUSES) {
      let open = 0;
      for (const square of house.squares) open |= board.candidates[square];

      for (const digits of picks) {
        // One of them is already placed.
        if ((open & digits) !== digits) continue;

        const squares = house.squares.filter(
          (square) => (board.candidates[square] & digits) !== 0,
        );
        if (squares.length !== size) continue;

        const eliminated = candidatesAmong(
          board,
          squares,
          ALL_DIGITS & ~digits,
        );
        if (eliminated.length === 0) continue;

        return {
          kind: 'elimination',
          technique,
          squares,
          digits: digitsIn(digits),
          houses: [house],
          eliminated,
        };
      }
    }
  };
};

/** Two squares in a house with the same two digits between them. */
export const findNakedPair = findNakedSubset('naked-pair', 2);

/** Three squares in a house with three digits between them. */
export const findNakedTriple = findNakedSubset('naked-triple', 3);

/** Two digits in a house with the same two squares left. */
export const findHiddenPair = findHiddenSubset('hidden-pair', 2);

/** Three digits in a house with three squares left between them. */
export const findHiddenTriple = findHiddenSubset('hidden-triple', 3);
