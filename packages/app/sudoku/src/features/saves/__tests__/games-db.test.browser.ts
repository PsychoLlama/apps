import { deleteDB } from 'idb';
import { generatePuzzle, type Difficulty } from '../../engine';
import { squaresOf } from '../../game/game';
import {
  deleteUnfinished,
  findUnfinished,
  readUnfinishedDifficulties,
  saveProgress,
  startGame,
  type Progress,
} from '../games-db';

const PUZZLE = generatePuzzle({ difficulty: 'beginner', seed: 'one' });
const OTHER = generatePuzzle({ difficulty: 'beginner', seed: 'two' });
const EASY = generatePuzzle({ difficulty: 'easy', seed: 'one' });

const progressOn = (puzzle: typeof PUZZLE): Progress => ({
  squares: squaresOf(puzzle),
  moves: [],
  hints: [],
  elapsed: 0,
});

const start = (puzzle = PUZZLE) => startGame(puzzle, progressOn(puzzle));

beforeEach(async () => {
  await deleteDB('sudoku');
});

describe('startGame', () => {
  it('stores the game and gives it back with an id', async () => {
    const game = await start();

    expect(game).toMatchObject({ status: 'playing', puzzle: PUZZLE });
    expect(game.id).toBeTypeOf('number');
    expect(await findUnfinished('beginner')).toEqual(game);
  });

  it('gives back the unfinished game when there is one', async () => {
    const game = await start(PUZZLE);

    expect(await start(OTHER)).toEqual(game);
  });

  it('settles on one game when two start at once', async () => {
    const [left, right] = await Promise.all([start(PUZZLE), start(OTHER)]);

    expect(left.id).toBe(right.id);
  });

  it('allows a game at each difficulty', async () => {
    await start(PUZZLE);
    await start(EASY);

    expect(await readUnfinishedDifficulties()).toEqual(
      new Set<Difficulty>(['beginner', 'easy']),
    );
  });
});

describe('findUnfinished', () => {
  it('finds nothing at a difficulty without a game', async () => {
    await start(EASY);

    expect(await findUnfinished('beginner')).toBe(undefined);
  });
});

describe('saveProgress', () => {
  it('updates how far along the game is', async () => {
    const { id } = await start();
    const progress: Progress = {
      ...progressOn(PUZZLE),
      moves: [[{ index: 0, digit: undefined, notes: [3] }]],
      hints: [{ kind: 'single', elapsed: 1000 }],
      elapsed: 1500,
    };

    await saveProgress(id, progress, false);

    expect(await findUnfinished('beginner')).toMatchObject(progress);
  });

  it('makes room for a new game once solved', async () => {
    const { id } = await start(PUZZLE);

    await saveProgress(id, progressOn(PUZZLE), true);

    expect(await findUnfinished('beginner')).toBe(undefined);
    expect(await readUnfinishedDifficulties()).toEqual(new Set());
    expect((await start(OTHER)).id).not.toBe(id);
  });

  it("doesn't reopen a solved game", async () => {
    const { id } = await start();
    await saveProgress(id, progressOn(PUZZLE), true);

    await saveProgress(id, progressOn(PUZZLE), false);

    expect(await findUnfinished('beginner')).toBe(undefined);
  });

  it("doesn't bring back a deleted game", async () => {
    const { id } = await start();
    await deleteUnfinished('beginner');

    await saveProgress(id, progressOn(PUZZLE), false);

    expect(await findUnfinished('beginner')).toBe(undefined);
  });
});

describe('deleteUnfinished', () => {
  it('only touches the difficulty asked for', async () => {
    await start(PUZZLE);
    await start(EASY);

    await deleteUnfinished('beginner');

    expect(await readUnfinishedDifficulties()).toEqual(
      new Set<Difficulty>(['easy']),
    );
  });
});
