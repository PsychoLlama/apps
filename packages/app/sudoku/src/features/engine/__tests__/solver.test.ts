import { TECHNIQUES } from '../difficulty';
import { findSolutions } from '../search';
import { solve } from '../solver';
import { parseGrid } from './parse-grid';

const EASY = parseGrid(`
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

describe('solve', () => {
  it('fills every empty square with its digit', () => {
    const [solution] = findSolutions(EASY, { limit: 1 });
    const steps = solve(EASY, TECHNIQUES) ?? [];

    const filled = [...EASY];
    for (const step of steps) {
      if (step.kind === 'placement') filled[step.square] = step.digit;
    }

    expect(filled).toEqual(solution);
  });

  it('gives up when the techniques fall short', () => {
    expect(solve(EASY, [])).toBe(undefined);
  });

  it('gives up when there is more than one solution', () => {
    const empty = EASY.map(() => 0);

    expect(solve(empty, TECHNIQUES)).toBe(undefined);
  });

  it('takes no steps on a full grid', () => {
    const [solution] = findSolutions(EASY, { limit: 1 });

    expect(solve(solution, TECHNIQUES)).toEqual([]);
  });
});
