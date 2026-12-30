/**
 * The app's database. Everything that touches IndexedDB lives in this
 * file; the rest of the app sees the functions it exports.
 *
 * It holds every game that was started, finished ones included, so they
 * can be looked back on. Which of them matter, and how many to keep going
 * at once, is up to the functions. The schema doesn't assume.
 *
 * Each call opens its own connection and closes it when done, so none
 * can block another tab's schema upgrade.
 *
 * Client-only: IndexedDB doesn't exist during SSG.
 */

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Difficulty, Puzzle } from '../engine';
import type { Before, HintUse, Square } from '../game/game';

const DATABASE_NAME = 'sudoku';

/** Object store holding one record per game, keyed by `id`. */
const GAMES_STORE = 'games';

/** Finds games by status, then difficulty, then when they were played. */
const PROGRESS_INDEX = 'progress';

/** What changes about a game as it's played. */
export interface Progress {
  /** All 81 squares, row by row. */
  squares: Square[];

  /** Every move since the start, oldest first. */
  moves: Before[][];

  /**
   * Every hint taken, oldest first. Kept one by one, since some kinds
   * help more than others.
   */
  hints: HintUse[];

  /** How long it's been played, in milliseconds. */
  elapsed: number;
}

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

interface GamesSchema extends DBSchema {
  [GAMES_STORE]: {
    key: number;
    value: SavedGame;
    indexes: {
      [PROGRESS_INDEX]: [SavedGame['status'], Difficulty, number];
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

/**
 * Record a new game, and give it back as stored. If there's already an
 * unfinished one at its difficulty, gives that back instead: another tab
 * got there first.
 */
export const startGame = (
  puzzle: Puzzle,
  progress: Progress,
): Promise<SavedGame> =>
  withDatabase(async (database) => {
    const transaction = database.transaction(GAMES_STORE, 'readwrite');
    const existing = await transaction.store
      .index(PROGRESS_INDEX)
      .get(unfinishedAt(puzzle.difficulty));
    if (existing) return existing;

    const now = Date.now();
    const game: Omit<SavedGame, 'id'> = {
      ...progress,
      status: 'playing',
      puzzle,
      startedAt: now,
      updatedAt: now,
    };

    // The store fills in `id`; the cast covers its absence on the way in.
    const id = await transaction.store.add(game as SavedGame);
    await transaction.done;
    return { ...game, id };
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
