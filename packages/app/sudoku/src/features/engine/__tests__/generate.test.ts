import { DIFFICULTIES, requirementsOf, TECHNIQUES } from '../difficulty';
import { generatePuzzle } from '../generate';
import { findSolutions } from '../search';
import { solve } from '../solver';

describe('generatePuzzle', () => {
  it('keeps making the puzzles it always has', () => {
    const puzzles = DIFFICULTIES.map((difficulty) => {
      const { id, givens } = generatePuzzle({ difficulty, seed: 'test' });
      return `${id} ${givens.join('')}`;
    });

    // If these change, every ID leads to a new puzzle. Raise the version
    // in `puzzle-id.ts`.
    expect(puzzles).toMatchInlineSnapshot(`
      [
        "v1:beginner:test 350000000012380500890056040060400928700090005925001070030710096009028730000000054",
        "v1:easy:test 706180000201000800000902050000010500508703409009020000020601000004000603000098204",
        "v1:medium:test 050160024000000700008023000004200090020000080070001600000350100005000000790046030",
        "v1:hard:test 000308007000105400087000600700000960050000030062000001004000180008401000600902000",
        "v1:extreme:test 005071000010000000730800120040052000100060002000410080098005017000000050000230600",
      ]
    `);
  });

  it('makes different puzzles for different seeds', () => {
    const left = generatePuzzle({ difficulty: 'easy', seed: 'one' });
    const right = generatePuzzle({ difficulty: 'easy', seed: 'two' });

    expect(left.solution).not.toEqual(right.solution);
  });

  describe.each(DIFFICULTIES)('at %s', (difficulty) => {
    const puzzles = ['one', 'two', 'three'].map((seed) =>
      generatePuzzle({ difficulty, seed }),
    );

    it('has one solution', () => {
      for (const { givens, solution } of puzzles) {
        expect(findSolutions(givens, { limit: 2 })).toEqual([solution]);
      }
    });

    it('needs a technique of its own level, and none beyond', () => {
      const { allowed, required } = requirementsOf(difficulty);
      const easier = allowed.filter(
        (technique) => !required.includes(technique),
      );

      for (const { givens } of puzzles) {
        expect(solve(givens, allowed)).toBeDefined();
        expect(solve(givens, easier)).toBe(undefined);
      }
    });

    it('never rules out a digit of the solution', () => {
      for (const { givens, solution } of puzzles) {
        for (const step of solve(givens, TECHNIQUES) ?? []) {
          if (step.kind === 'placement') {
            expect(step.digit).toBe(solution[step.square]);
            continue;
          }

          for (const { square, digit } of step.eliminated) {
            expect(digit).not.toBe(solution[square]);
          }
        }
      }
    });

    it('leaves clues in a pattern that looks the same upside down', () => {
      const { minClues } = requirementsOf(difficulty);

      for (const { givens } of puzzles) {
        const pattern = givens.map((digit) => digit !== 0);
        expect(pattern).toEqual(pattern.toReversed());
        expect(pattern.filter(Boolean).length).toBeGreaterThanOrEqual(minClues);
      }
    });
  });
});
