import { createBoard } from './board';
import { digitsIn } from './digit-set';
import { PEERS, SQUARES, type Grid } from './grid';

/** Find the filled squares that don't match the solution. */
export const findMistakes = (grid: Grid, solution: Grid): number[] =>
  SQUARES.filter(
    (square) => grid[square] !== 0 && grid[square] !== solution[square],
  );

/**
 * Find the squares that break the rules: their digit appears again in the
 * same row, column, or box. Says nothing about the solution.
 */
export const findMismatches = (grid: Grid): number[] =>
  SQUARES.filter(
    (square) =>
      grid[square] !== 0 &&
      PEERS[square].some((peer) => grid[peer] === grid[square]),
  );

/**
 * List what each square could hold without breaking the rules, smallest
 * first. Filled squares have nothing.
 */
export const listCandidates = (grid: Grid): number[][] =>
  Array.from(createBoard(grid).candidates, digitsIn);
