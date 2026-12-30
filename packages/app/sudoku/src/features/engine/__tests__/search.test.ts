import { BOXES, COLUMNS, DIGITS, ROWS, SQUARES } from '../grid';
import { createRandom } from '../random';
import { findSolutions } from '../search';
import { parseGrid } from './parse-grid';

const EMPTY = SQUARES.map(() => 0);

const PUZZLE = parseGrid(`
  53..7....
  6..195...
  .98....6.
  8...6...3
  4..8.3..1
  7...2...6
  .6....28.
  ...419..5
  ....8..79
`);

describe('findSolutions', () => {
  it('fills in the only solution', () => {
    const solutions = findSolutions(PUZZLE, { limit: 2 });

    expect(solutions.map((grid) => grid.join(''))).toEqual([
      '534678912672195348198342567859761423426853791713924856961537284287419635345286179',
    ]);
  });

  it('stops at the limit', () => {
    expect(findSolutions(EMPTY, { limit: 3 })).toHaveLength(3);
  });

  it('finds nothing when a digit repeats in a house', () => {
    const broken = PUZZLE.with(2, 5);

    expect(findSolutions(broken, { limit: 1 })).toEqual([]);
  });

  it('fills an empty grid differently for each order', () => {
    const fill = (seed: string) =>
      findSolutions(EMPTY, { limit: 1, order: createRandom(seed).shuffle })[0];

    const grid = fill('one');
    expect(grid).toEqual(fill('one'));
    expect(grid).not.toEqual(fill('two'));

    for (const house of [...ROWS, ...COLUMNS, ...BOXES]) {
      const digits = house.squares.map((square) => grid[square]);
      expect(digits.toSorted((left, right) => left - right)).toEqual(DIGITS);
    }
  });
});
