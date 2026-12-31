import { deleteDB, openDB } from 'idb';
import { generatePuzzle, type Difficulty } from '../../engine';
import {
  countStock,
  deleteUnfinished,
  findUnfinished,
  listSolved,
  openGame,
  readUnfinishedDifficulties,
  saveProgress,
  startGame,
  stockPuzzle,
} from '../games-db';
import { freshProgress, type Progress } from '../progress';

const PUZZLE = generatePuzzle({ difficulty: 'beginner', seed: 'one' });
const OTHER = generatePuzzle({ difficulty: 'beginner', seed: 'two' });
const EASY = generatePuzzle({ difficulty: 'easy', seed: 'one' });

const start = (puzzle = PUZZLE) => startGame(puzzle);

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

describe('openGame', () => {
  it('has nothing without a game or a puzzle in stock', async () => {
    await stockPuzzle(EASY);

    expect(await openGame('beginner')).toBe(undefined);
  });

  it('picks up the unfinished game and leaves the stock alone', async () => {
    const game = await start(PUZZLE);
    await stockPuzzle(OTHER);

    expect(await openGame('beginner')).toEqual(game);
    expect((await countStock()).get('beginner')).toBe(1);
  });

  it('starts the oldest puzzle in stock and takes it out', async () => {
    await stockPuzzle(PUZZLE);
    await stockPuzzle(OTHER);

    const game = await openGame('beginner');

    expect(game).toMatchObject({
      status: 'playing',
      puzzle: PUZZLE,
      ...freshProgress(PUZZLE),
    });
    expect(await findUnfinished('beginner')).toEqual(game);
    expect((await countStock()).get('beginner')).toBe(1);
  });

  it('settles on one game when two open at once', async () => {
    await stockPuzzle(PUZZLE);
    await stockPuzzle(OTHER);

    const [left, right] = await Promise.all([
      openGame('beginner'),
      openGame('beginner'),
    ]);

    expect(left).toEqual(right);
    expect((await countStock()).get('beginner')).toBe(1);
  });
});

describe('countStock', () => {
  it('counts each difficulty', async () => {
    await stockPuzzle(PUZZLE);
    await stockPuzzle(OTHER);
    await stockPuzzle(EASY);

    expect(Object.fromEntries(await countStock())).toEqual({
      beginner: 2,
      easy: 1,
      medium: 0,
      hard: 0,
      extreme: 0,
    });
  });
});

describe('migrations', () => {
  it('keeps games saved before there was a stock', async () => {
    const database = await openDB('sudoku', 1, {
      upgrade: (upgrading) => {
        upgrading
          .createObjectStore('games', { keyPath: 'id', autoIncrement: true })
          .createIndex('progress', [
            'status',
            'puzzle.difficulty',
            'updatedAt',
          ]);
      },
    });
    await database.add('games', {
      ...freshProgress(PUZZLE),
      status: 'playing',
      puzzle: PUZZLE,
      startedAt: 1,
      updatedAt: 1,
    });
    database.close();

    expect(await openGame('beginner')).toMatchObject({ puzzle: PUZZLE });
    await stockPuzzle(EASY);
    expect((await countStock()).get('easy')).toBe(1);
  });
});

describe('saveProgress', () => {
  it('updates how far along the game is', async () => {
    const { id } = await start();
    const progress: Progress = {
      ...freshProgress(PUZZLE),
      moves: [[{ index: 0, digit: undefined, notes: [3] }]],
      hints: [{ kind: 'single', elapsed: 1000 }],
      elapsed: 1500,
    };

    await saveProgress(id, progress, false);

    expect(await findUnfinished('beginner')).toMatchObject(progress);
  });

  it('makes room for a new game once solved', async () => {
    const { id } = await start(PUZZLE);

    await saveProgress(id, freshProgress(PUZZLE), true);

    expect(await findUnfinished('beginner')).toBe(undefined);
    expect(await readUnfinishedDifficulties()).toEqual(new Set());
    expect((await start(OTHER)).id).not.toBe(id);
  });

  it("doesn't reopen a solved game", async () => {
    const { id } = await start();
    await saveProgress(id, freshProgress(PUZZLE), true);

    await saveProgress(id, freshProgress(PUZZLE), false);

    expect(await findUnfinished('beginner')).toBe(undefined);
  });

  it("doesn't bring back a deleted game", async () => {
    const { id } = await start();
    await deleteUnfinished('beginner');

    await saveProgress(id, freshProgress(PUZZLE), false);

    expect(await findUnfinished('beginner')).toBe(undefined);
  });
});

describe('listSolved', () => {
  it('lists the solved games at a difficulty', async () => {
    const first = await start(PUZZLE);
    await saveProgress(first.id, freshProgress(PUZZLE), true);
    const easy = await start(EASY);
    await saveProgress(easy.id, freshProgress(EASY), true);
    await start(OTHER);

    expect(await listSolved('beginner')).toMatchObject([
      { id: first.id, status: 'solved', puzzle: PUZZLE },
    ]);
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
