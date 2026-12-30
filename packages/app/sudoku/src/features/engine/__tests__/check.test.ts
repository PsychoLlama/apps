import { findMismatches, findMistakes, listCandidates } from '../check';
import { generatePuzzle } from '../generate';

const { givens, solution } = generatePuzzle({
  difficulty: 'easy',
  seed: 'check',
});

const EMPTY = Array.from({ length: 81 }, () => 0);

describe('findMistakes', () => {
  it('compares filled squares with the solution', () => {
    const square = givens.indexOf(0);
    const wrong = (solution[square] % 9) + 1;

    expect(findMistakes(givens, solution)).toEqual([]);
    expect(findMistakes(givens.with(square, wrong), solution)).toEqual([
      square,
    ]);
  });
});

describe('findMismatches', () => {
  it.each([
    ['row', 8],
    ['column', 72],
    ['box', 10],
  ])('finds both copies in a %s', (_house, other) => {
    expect(findMismatches(EMPTY.with(0, 5).with(other, 5))).toEqual([0, other]);
  });

  it('allows a digit again elsewhere', () => {
    expect(findMismatches(EMPTY.with(0, 5).with(40, 5))).toEqual([]);
    expect(findMismatches(solution)).toEqual([]);
  });
});

describe('listCandidates', () => {
  it('leaves out what the rules do', () => {
    const candidates = listCandidates(EMPTY.with(0, 5).with(80, 6));

    expect(candidates[0]).toEqual([]);
    expect(candidates[8]).toEqual([1, 2, 3, 4, 7, 8, 9]);
    expect(candidates[40]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});
