/**
 * All 81 squares, row by row. `0` is an empty square. A square's position
 * in the grid is its index, from 0.
 */
export type Grid = readonly number[];

/** A row, column, or box: nine squares that hold each digit once. */
export interface House {
  /** Which way the squares are grouped. */
  kind: 'row' | 'column' | 'box';

  /** Its place among its kind, from 0. Boxes count left to right, then down. */
  index: number;

  /** Positions of its nine squares, in reading order. */
  squares: readonly number[];
}

/** How many squares a grid has. */
export const SQUARE_COUNT = 81;

/** Every digit a square can hold. */
export const DIGITS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Every position in a grid. */
export const SQUARES: readonly number[] = Array.from(
  { length: SQUARE_COUNT },
  (_item, square) => square,
);

/** The row a square is in, from 0. */
export const rowOf = (square: number): number => Math.floor(square / 9);

/** The column a square is in, from 0. */
export const columnOf = (square: number): number => square % 9;

/** The box a square is in, from 0. */
export const boxOf = (square: number): number =>
  Math.floor(rowOf(square) / 3) * 3 + Math.floor(columnOf(square) / 3);

const housesOf = (
  kind: House['kind'],
  indexOf: (square: number) => number,
): readonly House[] =>
  Array.from({ length: 9 }, (_item, index) => ({
    kind,
    index,
    squares: SQUARES.filter((square) => indexOf(square) === index),
  }));

/** The nine rows, top to bottom. */
export const ROWS = housesOf('row', rowOf);

/** The nine columns, left to right. */
export const COLUMNS = housesOf('column', columnOf);

/** The nine boxes, left to right, then down. */
export const BOXES = housesOf('box', boxOf);

/** Whether two different squares share a house, so can't share a digit. */
export const arePeers = (left: number, right: number): boolean =>
  left !== right &&
  (rowOf(left) === rowOf(right) ||
    columnOf(left) === columnOf(right) ||
    boxOf(left) === boxOf(right));

/** For each square, the 20 others it shares a house with. */
export const PEERS: readonly (readonly number[])[] = SQUARES.map((square) =>
  SQUARES.filter((other) => arePeers(square, other)),
);
