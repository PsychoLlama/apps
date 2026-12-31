import { generatePuzzle } from '../../engine';
import type { SavedGame } from '../../saves/games-db';
import { freshProgress } from '../../saves/progress';
import { rankGame } from '../ranking';

const BEGINNER = generatePuzzle({ difficulty: 'beginner', seed: 'rank' });
const EASY = generatePuzzle({ difficulty: 'easy', seed: 'rank' });

const solved = (
  id: number,
  elapsed: number,
  rest?: Partial<SavedGame>,
): SavedGame => ({
  ...freshProgress(BEGINNER),
  id,
  elapsed,
  status: 'solved',
  puzzle: BEGINNER,
  startedAt: 0,
  updatedAt: id,
  solvedAt: id,
  ...rest,
});

describe('rankGame', () => {
  it('places a game by time and lists the ten fastest', () => {
    const games = Array.from({ length: 12 }, (_unused, index) =>
      solved(index + 1, 12_000 - index * 1000),
    );

    const ranking = rankGame(games, 1);

    expect(ranking).toMatchObject({ place: 12, hints: 0 });
    expect(ranking?.top.map(({ id }) => id)).toEqual([
      12, 11, 10, 9, 8, 7, 6, 5, 4, 3,
    ]);
  });

  it('only compares games as hard, that did as well without hints', () => {
    const hints = [{ kind: 'single', elapsed: 1 }] as const;
    const games = [
      solved(1, 5000),
      solved(2, 1000, { hints: [...hints] }),
      solved(3, 1000, { puzzle: EASY }),
      solved(4, 9000, { hints: [...hints] }),
    ];

    expect(rankGame(games, 1)).toMatchObject({ place: 1 });
    expect(rankGame(games, 4)).toMatchObject({
      place: 2,
      hints: 1,
    });
  });

  it('puts the older of two equal times first', () => {
    const games = [solved(2, 5000), solved(1, 5000)];

    expect(rankGame(games, 2)?.place).toBe(2);
  });

  it('has nothing to say about a game that was never recorded', () => {
    expect(rankGame([solved(1, 5000)], 2)).toBe(undefined);
  });
});
