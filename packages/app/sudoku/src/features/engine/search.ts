import { ALL_DIGITS, digitsIn, only, sizeOf, type DigitSet } from './digit-set';
import { boxOf, columnOf, rowOf, SQUARES, type Grid } from './grid';

interface SearchOptions {
  /** Stop after this many solutions. Two is enough to rule out uniqueness. */
  limit: number;

  /** The order to try a square's digits in. Smallest first by default. */
  order?: (digits: readonly number[]) => readonly number[];
}

/**
 * Solve a grid by trial and error, as no person would. Finds the ways to
 * fill it in, up to a limit.
 */
export const findSolutions = (
  grid: Grid,
  { limit, order = (digits) => digits }: SearchOptions,
): Grid[] => {
  const filled = [...grid];
  const rows = new Uint16Array(9);
  const columns = new Uint16Array(9);
  const boxes = new Uint16Array(9);
  const solutions: Grid[] = [];

  /** Put a digit in or take it back out. */
  const toggle = (square: number, digit: number) => {
    rows[rowOf(square)] ^= only(digit);
    columns[columnOf(square)] ^= only(digit);
    boxes[boxOf(square)] ^= only(digit);
  };

  const openDigits = (square: number): DigitSet =>
    ALL_DIGITS &
    ~(rows[rowOf(square)] | columns[columnOf(square)] | boxes[boxOf(square)]);

  /** The empty square with the fewest digits left to try. */
  const tightestSquare = () => {
    let tightest: number | undefined;
    let fewest = Infinity;
    for (const square of SQUARES) {
      if (filled[square] !== 0) continue;
      const size = sizeOf(openDigits(square));
      if (size >= fewest) continue;
      tightest = square;
      fewest = size;
      if (size <= 1) break;
    }
    return tightest;
  };

  const search = () => {
    const square = tightestSquare();
    if (square === undefined) {
      solutions.push([...filled]);
      return;
    }

    for (const digit of order(digitsIn(openDigits(square)))) {
      filled[square] = digit;
      toggle(square, digit);
      search();
      toggle(square, digit);
      filled[square] = 0;
      if (solutions.length >= limit) return;
    }
  };

  for (const square of SQUARES) {
    const digit = filled[square];
    if (digit === 0) continue;

    // Two of the same digit in one house: nothing solves it.
    if ((openDigits(square) & only(digit)) === 0) return [];
    toggle(square, digit);
  }

  search();
  return solutions;
};
