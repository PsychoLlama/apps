/**
 * The scan history's database. Everything that touches IndexedDB for
 * history lives in this file; the rest of the app sees the handful of
 * functions it exports and the {@link HistoryEntry} shape.
 *
 * Each call opens its own connection and closes it when done. No
 * connection outlives a call, so none can block another tab's schema
 * upgrade or be left dangling by a page that forgot to close it.
 *
 * Client-only: IndexedDB doesn't exist during SSG.
 */

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

/** The app's database. The history is one table. */
const DATABASE_NAME = 'qr';

/** Object store holding one record per code, keyed by `id`. */
const HISTORY_STORE = 'history';

/** How a code came to be in the history: read by the camera, or made here. */
export type HistoryOrigin = 'scanned' | 'generated';

/**
 * One code, as persisted. Holds only what the code says and where it
 * came from. How a code is interpreted (link, Wi-Fi, contact, …) is
 * derived from `text` and deliberately not stored, so a change to the
 * parser never leaves stale interpretations on disk.
 */
export interface HistoryEntry {
  /**
   * Assigned by the database, ascending in the order codes were
   * recorded. Stable for the life of the entry.
   */
  id: number;

  /** Whether the code was scanned or generated. */
  origin: HistoryOrigin;

  /** When the code was scanned or generated. Epoch milliseconds. */
  createdAt: number;

  /** The code's contents, exactly as read or written. */
  text: string;

  /** The code's symbology, e.g. `"QR_CODE"`. */
  format: string;
}

/** What a caller supplies to record a code; the database assigns the id. */
export type NewHistoryEntry = Omit<HistoryEntry, 'id'>;

interface HistorySchema extends DBSchema {
  [HISTORY_STORE]: {
    key: number;
    value: HistoryEntry;
  };
}

type HistoryDatabase = IDBPDatabase<HistorySchema>;

/**
 * Every schema change, oldest first. A step's position is the version it
 * upgrades to (index 0 creates v1), and the list's length is the version
 * this code opens the database at. To change the stores, append a step.
 * Never edit, reorder, or remove one that has shipped.
 */
const MIGRATIONS: ReadonlyArray<(database: HistoryDatabase) => void> = [
  // v1: codes keyed by an ascending id, which doubles as their order.
  (database) => {
    database.createObjectStore(HISTORY_STORE, {
      keyPath: 'id',
      autoIncrement: true,
    });
  },
];

// Open a connection, run `task`, and close it whatever happens. Closing
// waits for the task's transactions to finish.
const withDatabase = async <Result>(
  task: (database: HistoryDatabase) => Promise<Result>,
): Promise<Result> => {
  const database = await openDB<HistorySchema>(
    DATABASE_NAME,
    MIGRATIONS.length,
    {
      upgrade: (upgrading, oldVersion) => {
        MIGRATIONS.slice(oldVersion).forEach((migrate) => migrate(upgrading));
      },
    },
  );

  try {
    return await task(database);
  } finally {
    database.close();
  }
};

/** Record a code. Resolves to the entry as stored, id included. */
export const recordCode = (code: NewHistoryEntry): Promise<HistoryEntry> =>
  withDatabase(async (database) => {
    // The store fills in `id`; the cast covers its absence on the way in.
    const id = await database.add(HISTORY_STORE, code as HistoryEntry);

    return { ...code, id };
  });

/** Every recorded code, newest first. */
export const readHistory = (): Promise<HistoryEntry[]> =>
  withDatabase(async (database) =>
    (await database.getAll(HISTORY_STORE)).reverse(),
  );

/** Erase one recorded code. A no-op if it's already gone. */
export const deleteCode = (id: number): Promise<void> =>
  withDatabase((database) => database.delete(HISTORY_STORE, id));

/** Erase every recorded code. */
export const clearHistory = (): Promise<void> =>
  withDatabase((database) => database.clear(HISTORY_STORE));
