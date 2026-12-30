import { candidatesAmong } from '../board';
import { only, sizeOf } from '../digit-set';
import { COLUMNS, DIGITS, ROWS } from '../grid';
import type { Technique } from '../step';
import { combinations } from './combinations';
import type { Finder } from './technique';

const DIRECTIONS = [
  { lines: ROWS, crossings: COLUMNS },
  { lines: COLUMNS, crossings: ROWS },
];

/**
 * A digit that some rows can only have in as many columns. Those rows use
 * up the columns, so no other row can have it there. Works with rows and
 * columns swapped, too.
 */
const findFish = (technique: Technique, size: number): Finder => {
  const picks = combinations(9, size);

  return (board) => {
    for (const digit of DIGITS) {
      for (const { lines, crossings } of DIRECTIONS) {
        // For each line, the set of crossings it could have the digit in.
        const places = lines.map((line) =>
          line.squares.reduce(
            (set, square, index) =>
              (board.candidates[square] & only(digit)) === 0
                ? set
                : set | only(index),
            0,
          ),
        );

        for (const pick of picks) {
          if (pick.some((index) => sizeOf(places[index]) < 2)) continue;

          const covered = pick.reduce((set, index) => set | places[index], 0);
          if (sizeOf(covered) !== size) continue;

          const base = pick.map((index) => lines[index]);
          const cover = crossings.filter(
            ({ index }) => (covered & only(index)) !== 0,
          );
          const inBase = new Set(base.flatMap((line) => line.squares));
          const crossed = cover.flatMap((line) => line.squares);

          const eliminated = candidatesAmong(
            board,
            crossed.filter((square) => !inBase.has(square)),
            only(digit),
          );
          if (eliminated.length === 0) continue;

          return {
            kind: 'elimination',
            technique,
            squares: crossed.filter(
              (square) =>
                inBase.has(square) &&
                (board.candidates[square] & only(digit)) !== 0,
            ),
            digits: [digit],
            houses: [...base, ...cover],
            eliminated,
          };
        }
      }
    }
  };
};

/** Two lines that share the same two places for a digit. */
export const findXWing = findFish('x-wing', 2);

/** Three lines with three places for a digit between them. */
export const findSwordfish = findFish('swordfish', 3);
