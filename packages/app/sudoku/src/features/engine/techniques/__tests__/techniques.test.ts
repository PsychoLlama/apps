import type { Board } from '../../board';
import { ALL_DIGITS, only } from '../../digit-set';
import { SQUARE_COUNT } from '../../grid';
import { findSwordfish, findXWing } from '../fish';
import { findClaiming, findPointing } from '../intersections';
import {
  findHiddenSingleInBox,
  findHiddenSingleInLine,
  findNakedSingle,
} from '../singles';
import {
  findHiddenPair,
  findHiddenTriple,
  findNakedPair,
  findNakedTriple,
} from '../subsets';
import { findXyWing } from '../xy-wing';

/** A square's position from its row and column, from 0. */
const at = (row: number, column: number) => row * 9 + column;

const setOf = (digits: readonly number[]) =>
  digits.reduce((set, digit) => set | only(digit), 0);

/** A board where anything goes, but for the squares listed. */
const boardWith = (
  changes: readonly (readonly [square: number, digits: readonly number[]])[],
): Board => {
  const candidates = new Uint16Array(SQUARE_COUNT).fill(ALL_DIGITS);
  for (const [square, digits] of changes) candidates[square] = setOf(digits);
  return { empty: SQUARE_COUNT, candidates };
};

/** A board where the squares listed can't have the digit. */
const boardWithout = (digit: number, squares: readonly number[]): Board => {
  const board = boardWith([]);
  for (const square of squares) board.candidates[square] &= ~only(digit);
  return board;
};

const range = (length: number) =>
  Array.from({ length }, (_item, index) => index);
const rowExcept = (row: number, columns: readonly number[]) =>
  range(9)
    .filter((column) => !columns.includes(column))
    .map((column) => at(row, column));

describe('singles', () => {
  it('finds the last square for a digit in a box', () => {
    const others = [0, 1, 2, 9, 10, 11, 18, 19];
    const step = findHiddenSingleInBox(boardWithout(5, others));

    expect(step).toMatchObject({
      kind: 'placement',
      technique: 'hidden-single-box',
      square: at(2, 2),
      digit: 5,
      house: { kind: 'box', index: 0 },
    });
  });

  it('finds the last square for a digit in a row', () => {
    const step = findHiddenSingleInLine(boardWithout(5, rowExcept(4, [7])));

    expect(step).toMatchObject({
      technique: 'hidden-single-line',
      square: at(4, 7),
      digit: 5,
      house: { kind: 'row', index: 4 },
    });
  });

  it('finds the last digit for a square', () => {
    const step = findNakedSingle(boardWith([[at(3, 3), [8]]]));

    expect(step).toEqual({
      kind: 'placement',
      technique: 'naked-single',
      square: at(3, 3),
      digit: 8,
    });
  });
});

describe('intersections', () => {
  it('clears a row that a box points along', () => {
    const board = boardWithout(5, [9, 10, 11, 18, 19, 20]);

    expect(findPointing(board)).toMatchObject({
      technique: 'pointing',
      squares: [0, 1, 2],
      digits: [5],
      houses: [
        { kind: 'box', index: 0 },
        { kind: 'row', index: 0 },
      ],
      eliminated: [3, 4, 5, 6, 7, 8].map((square) => ({ square, digit: 5 })),
    });
  });

  it('clears a box that a row claims', () => {
    const board = boardWithout(5, rowExcept(0, [0, 1, 2]));

    expect(findClaiming(board)).toMatchObject({
      technique: 'claiming',
      squares: [0, 1, 2],
      digits: [5],
      eliminated: [9, 10, 11, 18, 19, 20].map((square) => ({
        square,
        digit: 5,
      })),
    });
  });
});

describe('subsets', () => {
  it('clears a house around a naked pair', () => {
    const step = findNakedPair(
      boardWith([
        [0, [1, 2]],
        [1, [1, 2]],
      ]),
    );

    expect(step).toMatchObject({
      technique: 'naked-pair',
      squares: [0, 1],
      digits: [1, 2],
      houses: [{ kind: 'box', index: 0 }],
    });
    expect(step).toHaveProperty('eliminated.length', 14);
  });

  it('allows a naked triple whose squares each lack a digit', () => {
    const step = findNakedTriple(
      boardWith([
        [0, [1, 2]],
        [1, [2, 3]],
        [2, [1, 3]],
      ]),
    );

    expect(step).toMatchObject({
      technique: 'naked-triple',
      squares: [0, 1, 2],
      digits: [1, 2, 3],
    });
  });

  it('clears the squares of a hidden pair', () => {
    const board = boardWithout(1, rowExcept(0, [0, 8]));
    for (const square of rowExcept(0, [0, 8])) {
      board.candidates[square] &= ~only(2);
    }

    expect(findHiddenPair(board)).toMatchObject({
      technique: 'hidden-pair',
      squares: [0, 8],
      digits: [1, 2],
      houses: [{ kind: 'row', index: 0 }],
      eliminated: [0, 8].flatMap((square) =>
        [3, 4, 5, 6, 7, 8, 9].map((digit) => ({ square, digit })),
      ),
    });
  });

  it('clears the squares of a hidden triple', () => {
    const board = boardWith(
      rowExcept(0, [0, 4, 8]).map((square) => [square, [4, 5, 6, 7, 8, 9]]),
    );

    expect(findHiddenTriple(board)).toMatchObject({
      technique: 'hidden-triple',
      squares: [0, 4, 8],
      digits: [1, 2, 3],
    });
  });
});

describe('fish', () => {
  it('clears the columns of an X-wing', () => {
    const board = boardWithout(7, [
      ...rowExcept(0, [1, 5]),
      ...rowExcept(4, [1, 5]),
    ]);

    expect(findXWing(board)).toMatchObject({
      technique: 'x-wing',
      squares: [at(0, 1), at(4, 1), at(0, 5), at(4, 5)],
      digits: [7],
      eliminated: [1, 5].flatMap((column) =>
        [1, 2, 3, 5, 6, 7, 8].map((row) => ({
          square: at(row, column),
          digit: 7,
        })),
      ),
    });
  });

  it('allows a swordfish whose lines each lack a place', () => {
    const board = boardWithout(7, [
      ...rowExcept(0, [1, 5]),
      ...rowExcept(4, [5, 8]),
      ...rowExcept(7, [1, 8]),
    ]);

    expect(findXWing(board)).toBe(undefined);
    expect(findSwordfish(board)).toMatchObject({
      technique: 'swordfish',
      digits: [7],
      houses: [
        { kind: 'row', index: 0 },
        { kind: 'row', index: 4 },
        { kind: 'row', index: 7 },
        { kind: 'column', index: 1 },
        { kind: 'column', index: 5 },
        { kind: 'column', index: 8 },
      ],
    });
  });
});

describe('XY-wing', () => {
  it('clears what both wings see', () => {
    const board = boardWith([
      [at(0, 0), [1, 2]],
      [at(0, 6), [1, 3]],
      [at(5, 0), [2, 3]],
    ]);

    expect(findXyWing(board)).toEqual({
      kind: 'elimination',
      technique: 'xy-wing',
      squares: [at(0, 0), at(0, 6), at(5, 0)],
      digits: [1, 2, 3],
      houses: [],
      eliminated: [{ square: at(5, 6), digit: 3 }],
    });
  });

  it('needs the wings to cover both digits of the pivot', () => {
    const board = boardWith([
      [at(0, 0), [1, 2]],
      [at(0, 6), [1, 3]],
      [at(5, 0), [1, 3]],
    ]);

    expect(findXyWing(board)).toBe(undefined);
  });
});

it('finds nothing on an open board', () => {
  const board = boardWith([]);
  const finders = [
    findHiddenSingleInBox,
    findHiddenSingleInLine,
    findNakedSingle,
    findPointing,
    findClaiming,
    findNakedPair,
    findHiddenPair,
    findNakedTriple,
    findHiddenTriple,
    findXWing,
    findXyWing,
    findSwordfish,
  ];

  for (const find of finders) expect(find(board)).toBe(undefined);
});
