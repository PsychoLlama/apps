import { DIFFICULTIES } from '../difficulty';
import { generatePuzzle } from '../generate';
import { SQUARES } from '../grid';
import { findHint } from '../hint';
import { createRandom } from '../random';

describe('findHint', () => {
  const { givens, solution } = generatePuzzle({
    difficulty: 'easy',
    seed: 'hint',
  });

  it('points out mistakes before anything else', () => {
    const [first, second] = SQUARES.filter((square) => givens[square] === 0);
    const wrong = (square: number) => (solution[square] % 9) + 1;
    const grid = givens
      .with(first, wrong(first))
      .with(second, solution[second]);

    expect(findHint(grid, solution)).toEqual({
      kind: 'mistakes',
      squares: [first],
    });
  });

  it('has nothing to say about a finished puzzle', () => {
    expect(findHint(solution, solution)).toBe(undefined);
  });

  it.each(DIFFICULTIES)(
    'leads all the way through a puzzle at %s',
    (difficulty) => {
      const puzzle = generatePuzzle({ difficulty, seed: 'hint' });
      let grid = puzzle.givens;

      while (grid.includes(0)) {
        const hint = findHint(grid, puzzle.solution);
        if (hint?.kind !== 'next') expect.fail('Expected a way forward.');

        const { square, digit } = hint.placement;
        expect(digit).toBe(puzzle.solution[square]);
        grid = grid.with(square, digit);
      }

      expect(grid).toEqual(puzzle.solution);
    },
  );

  it('works from any correct position, not just its own path', () => {
    const puzzle = generatePuzzle({ difficulty: 'extreme', seed: 'hint' });
    const random = createRandom('positions');

    for (let round = 0; round < 50; round += 1) {
      const filled = new Set(random.shuffle(SQUARES).slice(0, round));
      const grid = puzzle.givens.map((digit, square) =>
        filled.has(square) ? puzzle.solution[square] : digit,
      );

      expect(findHint(grid, puzzle.solution)).toMatchObject({ kind: 'next' });
    }
  });
});
