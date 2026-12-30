/** What one square of the board shows. */
export interface BoardCell {
  /** The digit in the square. Leave out when it's empty. */
  digit?: number;

  /** Whether the digit came with the puzzle, so it can't be changed. */
  given: boolean;

  /** Candidates penciled into an empty square. Eight at most. */
  notes: readonly number[];
}

/** The puzzle's own digits, row by row. `0` is an empty square. */
const GIVENS =
  '530070000600195000098000060800060003400803001700020006060000280000419005000080079';

/** Digits filled in since, by position. They finish off the 6s. */
const ENTRIES: Readonly<Record<number, number>> = {
  2: 4,
  3: 6,
  28: 5,
  30: 7,
  38: 6,
  69: 6,
  77: 6,
};

const NOTES: Readonly<Record<number, readonly number[]>> = {
  10: [2],
  11: [2, 7],
  42: [1, 2, 3, 4, 5, 7, 8, 9],
  56: [1, 3, 5, 7, 9],
  64: [2, 7, 8],
};

/**
 * A half-played game, to design the board against. Goes away once games
 * are real.
 */
export const SAMPLE_CELLS: readonly BoardCell[] = Array.from(
  GIVENS,
  (character, index) => {
    const given = character !== '0';

    return {
      digit: given ? Number(character) : ENTRIES[index],
      given,
      notes: NOTES[index] ?? [],
    };
  },
);

/** The selected square: row 4, column 4. */
export const SAMPLE_SELECTED = 30;
