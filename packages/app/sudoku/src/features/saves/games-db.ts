/**
 * The app's database. Everything that touches IndexedDB lives in this
 * file; the rest of the app sees the functions it exports.
 *
 * It holds every game that was started, finished ones included, so they
 * can be looked back on, and puzzles that are ready to start. Which of them matter, and how many to keep going
 * at once, is up to the functions. The schema doesn't assume.
 *
 * Each call opens its own connection and closes it when done, so none
 * can block another tab's schema upgrade.
 *
 * Client-only: IndexedDB doesn't exist during SSG.
 */

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { DIFFICULTIES, type Difficulty, type Puzzle } from '../engine';
import { freshProgress, type Progress } from './progress';

const DATABASE_NAME = 'sudoku';

/** Object store holding one record per game, keyed by `id`. */
const GAMES_STORE = 'games';

/** Finds games by status, then difficulty, then when they were played. */
const PROGRESS_INDEX = 'progress';

/** Object store holding puzzles nobody has started, oldest first. */
const PUZZLES_STORE = 'puzzles';

/** Finds puzzles by difficulty. */
const DIFFICULTY_INDEX = 'difficulty';

/** One game, as persisted. */
export interface SavedGame extends Progress {
  /**
   * Assigned by the database, ascending in the order games were started.
   * Not the puzzle's ID, since a puzzle can be played more than once.
   */
  id: number;

  /** Whether it's still going. */
  status: 'playing' | 'solved';

  /**
   * The whole puzzle, and not just its ID. A later version of the
   * generator may not make the same one.
   */
  puzzle: Puzzle;

  /** When it was started. Epoch milliseconds. */
  startedAt: number;

  /** When it was last saved. Epoch milliseconds. */
  updatedAt: number;

  /** When it was solved, if it has been. Epoch milliseconds. */
  solvedAt?: number;
}

/** A puzzle that's ready to start, as persisted. */
interface StockedPuzzle {
  /** Assigned by the database, ascending in the order they were made. */
  id: number;

  /** The puzzle. */
  puzzle: Puzzle;
}

interface GamesSchema extends DBSchema {
  [GAMES_STORE]: {
    key: number;
    value: SavedGame;
    indexes: {
      [PROGRESS_INDEX]: [SavedGame['status'], Difficulty, number];
    };
  };
  [PUZZLES_STORE]: {
    key: number;
    value: StockedPuzzle;
    indexes: {
      [DIFFICULTY_INDEX]: Difficulty;
    };
  };
}

type GamesDatabase = IDBPDatabase<GamesSchema>;

/**
 * Every schema change, oldest first. A step's position is the version it
 * upgrades to (index 0 creates v1), and the list's length is the version
 * this code opens the database at. To change the stores, append a step.
 * Never edit, reorder, or remove one that has shipped.
 */
const MIGRATIONS: readonly ((database: GamesDatabase) => void)[] = [
  // v1: games keyed by an ascending id.
  (database) => {
    database
      .createObjectStore(GAMES_STORE, { keyPath: 'id', autoIncrement: true })
      .createIndex(PROGRESS_INDEX, [
        'status',
        'puzzle.difficulty',
        'updatedAt',
      ]);
  },

  // v2: puzzles made ahead of time. A store of their own, since they can
  // all be thrown out without losing anything.
  (database) => {
    database
      .createObjectStore(PUZZLES_STORE, { keyPath: 'id', autoIncrement: true })
      .createIndex(DIFFICULTY_INDEX, 'puzzle.difficulty');
  },
];

// Open a connection, run `task`, and close it whatever happens. Closing
// waits for the task's transactions to finish.
const withDatabase = async <Result>(
  task: (database: GamesDatabase) => Promise<Result>,
): Promise<Result> => {
  const database = await openDB<GamesSchema>(DATABASE_NAME, MIGRATIONS.length, {
    upgrade: (upgrading, oldVersion) => {
      MIGRATIONS.slice(oldVersion).forEach((migrate) => migrate(upgrading));
    },
  });

  try {
    return await task(database);
  } finally {
    database.close();
  }
};

/** Every unfinished game at a difficulty, least recently played first. */
const unfinishedAt = (difficulty: Difficulty) =>
  IDBKeyRange.bound(
    ['playing', difficulty, -Infinity],
    ['playing', difficulty, Infinity],
  );

/** The unfinished game last played at a difficulty. */
export const findUnfinished = (
  difficulty: Difficulty,
): Promise<SavedGame | undefined> =>
  withDatabase(async (database) => {
    const games = await database.getAllFromIndex(
      GAMES_STORE,
      PROGRESS_INDEX,
      unfinishedAt(difficulty),
    );
    return games.at(-1);
  });

/** Every difficulty with an unfinished game. */
export const readUnfinishedDifficulties = (): Promise<
  ReadonlySet<Difficulty>
> =>
  withDatabase(async (database) => {
    const games = await database.getAllFromIndex(
      GAMES_STORE,
      PROGRESS_INDEX,
      IDBKeyRange.bound(['playing'], ['playing', []]),
    );
    return new Set(games.map((game) => game.puzzle.difficulty));
  });

// The store fills in `id`; the cast covers its absence on the way in.
const newGame = (puzzle: Puzzle): SavedGame => {
  const now = Date.now();
  const game: Omit<SavedGame, 'id'> = {
    ...freshProgress(puzzle),
    status: 'playing',
    puzzle,
    startedAt: now,
    updatedAt: now,
  };
  return game as SavedGame;
};

/**
 * Record a new game, and give it back as stored. If there's already an
 * unfinished one at its difficulty, gives that back instead: another tab
 * got there first.
 */
export const startGame = (puzzle: Puzzle): Promise<SavedGame> =>
  withDatabase(async (database) => {
    const transaction = database.transaction(GAMES_STORE, 'readwrite');
    const existing = await transaction.store
      .index(PROGRESS_INDEX)
      .get(unfinishedAt(puzzle.difficulty));
    if (existing) return existing;

    const game = newGame(puzzle);
    const id = await transaction.store.add(game);
    await transaction.done;
    return { ...game, id };
  });

/**
 * Pick up the unfinished game at a difficulty, or start one from the
 * stock. Gives `undefined` if there's neither.
 *
 * A puzzle leaves the stock in the same transaction that starts its game,
 * so no two games get the same one.
 */
export const openGame = (
  difficulty: Difficulty,
): Promise<SavedGame | undefined> =>
  withDatabase(async (database) => {
    const transaction = database.transaction(
      [GAMES_STORE, PUZZLES_STORE],
      'readwrite',
    );
    const games = transaction.objectStore(GAMES_STORE);
    const puzzles = transaction.objectStore(PUZZLES_STORE);

    const unfinished = await games
      .index(PROGRESS_INDEX)
      .getAll(unfinishedAt(difficulty));
    if (unfinished.length > 0) return unfinished.at(-1);

    const stocked = await puzzles.index(DIFFICULTY_INDEX).get(difficulty);
    if (!stocked) return undefined;

    const game = newGame(stocked.puzzle);
    const [id] = await Promise.all([
      games.add(game),
      puzzles.delete(stocked.id),
    ]);
    await transaction.done;
    return { ...game, id };
  });

/** Add a puzzle to the stock. */
export const stockPuzzle = (puzzle: Puzzle): Promise<void> =>
  withDatabase(async (database) => {
    // As in `newGame`, the store fills in `id`.
    await database.add(PUZZLES_STORE, { puzzle } as StockedPuzzle);
  });

/** How many puzzles are in stock, by difficulty. */
export const countStock = (): Promise<ReadonlyMap<Difficulty, number>> =>
  withDatabase(async (database) => {
    const { store } = database.transaction(PUZZLES_STORE);
    const index = store.index(DIFFICULTY_INDEX);

    return new Map(
      await Promise.all(
        DIFFICULTIES.map(
          async (difficulty) =>
            [difficulty, await index.count(difficulty)] as const,
        ),
      ),
    );
  });

/**
 * Save how far along a game is, and whether that solves it. Does nothing
 * for a game that's been solved or deleted, which another tab may have
 * done.
 */
export const saveProgress = (
  id: number,
  progress: Progress,
  solved: boolean,
): Promise<void> =>
  withDatabase(async (database) => {
    const transaction = database.transaction(GAMES_STORE, 'readwrite');
    const game = await transaction.store.get(id);
    if (game?.status !== 'playing') return;

    const now = Date.now();
    await transaction.store.put({
      ...game,
      ...progress,
      updatedAt: now,
      ...(solved && { status: 'solved', solvedAt: now }),
    });
    await transaction.done;
  });

/** Every solved game at a difficulty, the last one solved at the end. */
export const listSolved = (difficulty: Difficulty): Promise<SavedGame[]> =>
  withDatabase((database) =>
    database.getAllFromIndex(
      GAMES_STORE,
      PROGRESS_INDEX,
      IDBKeyRange.bound(
        ['solved', difficulty, -Infinity],
        ['solved', difficulty, Infinity],
      ),
    ),
  );

/** Delete whatever is unfinished at a difficulty. Solved games stay. */
export const deleteUnfinished = (difficulty: Difficulty): Promise<void> =>
  withDatabase(async (database) => {
    const transaction = database.transaction(GAMES_STORE, 'readwrite');
    const ids = await transaction.store
      .index(PROGRESS_INDEX)
      .getAllKeys(unfinishedAt(difficulty));
    await Promise.all(ids.map((id) => transaction.store.delete(id)));
    await transaction.done;
  });
