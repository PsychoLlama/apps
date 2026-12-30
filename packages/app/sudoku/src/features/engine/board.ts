import { ALL_DIGITS, digitsIn, only, type DigitSet } from './digit-set';
import { PEERS, SQUARE_COUNT, SQUARES, type Grid } from './grid';
import type { Candidate, Step } from './step';

/** A puzzle partway through being solved. Steps change it in place. */
export interface Board {
  /** How many squares are still empty. */
  empty: number;

  /** What each square could still be. Nothing, once it's filled. */
  candidates: Uint16Array;
}

const place = (board: Board, { square, digit }: Candidate) => {
  board.empty -= 1;
  board.candidates[square] = 0;
  for (const peer of PEERS[square]) board.candidates[peer] &= ~only(digit);
};

/** Start solving a grid. Rules out only what its digits do directly. */
export const createBoard = (grid: Grid): Board => {
  const board: Board = {
    empty: SQUARE_COUNT,
    candidates: new Uint16Array(SQUARE_COUNT).fill(ALL_DIGITS),
  };

  for (const square of SQUARES) {
    const digit = grid[square];
    if (digit !== 0) place(board, { square, digit });
  }

  return board;
};

/** Carry out a step. */
export const applyStep = (board: Board, step: Step): void => {
  if (step.kind === 'placement') {
    place(board, step);
    return;
  }

  for (const { square, digit } of step.eliminated) {
    board.candidates[square] &= ~only(digit);
  }
};

/** Which of `digits` are still possible in `squares`, one by one. */
export const candidatesAmong = (
  board: Board,
  squares: readonly number[],
  digits: DigitSet,
): Candidate[] =>
  squares.flatMap((square) =>
    digitsIn(board.candidates[square] & digits).map((digit) => ({
      square,
      digit,
    })),
  );
