import { gather, seq, task, type ValueOf } from '@lib/effects-next';
import { createLogger, toError } from '@lib/observability';
import { createCell, defineCell, defineCommand } from '@lib/state-next';
import type { Payload } from '@crate/qr-code';
import { requestParse, type DecoderConnection } from '../decoder/connection';
import {
  clearHistory,
  deleteCode,
  readHistory,
  recordCode,
  type HistoryEntry,
  type NewHistoryEntry,
} from './history-db';
import { $decoder } from '../decoder/decoder';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * A recorded code with what it carries worked out. The payload is derived
 * from the stored text on every read and never stored itself.
 */
export interface HistoryItem extends HistoryEntry {
  /** What the code carries. Opaque text if the parser couldn't say. */
  payload: Payload;
}

// A scan the parser fails on still belongs in the list, as plain text.
const classify = async (
  connection: DecoderConnection,
  entry: HistoryEntry,
): Promise<HistoryItem> => {
  try {
    return { ...entry, payload: await requestParse(connection, entry) };
  } catch (error) {
    logger.error('Failed to classify a scan in the history.', {
      error: toError(error),
    });

    return { ...entry, payload: { kind: 'text' } };
  }
};

/**
 * Every recorded code, newest first, read from the database and
 * classified when the plan is first held. Client-only, since it reads
 * IndexedDB.
 *
 * It doesn't follow the database afterwards. The changes that can
 * happen while it's on screen are a clear and a delete, which
 * {@link $clearHistory} and {@link $deleteCode} apply here themselves.
 * Codes are recorded from the scanner and the generator, where nothing
 * holds this, so the next hold reads them fresh.
 */
export const $history = seq([
  $decoder,
  task(async (connection: DecoderConnection) => {
    const recorded = await readHistory();
    const [entries] = createCell<readonly HistoryItem[]>(
      await Promise.all(recorded.map((entry) => classify(connection, entry))),
    );

    return entries;
  }),
]);

/** The history was erased. */
const $historyCleared = defineCommand([$history], ([, setEntries]) => () => {
  setEntries([]);
});

/** One scan was erased. */
const $scanDeleted = defineCommand(
  [$history],
  ([, setEntries]) =>
    (id: number) => {
      setEntries((entries) => entries.filter((entry) => entry.id !== id));
    },
);

/**
 * Add a code to the history, stamped with the current time. Never
 * rejects: history is a convenience, and a code must still show its
 * result when storage is full, blocked, or broken. Failures are logged.
 */
export const $recordCode = seq([
  task(
    () =>
      async (code: Omit<NewHistoryEntry, 'createdAt'>): Promise<void> => {
        try {
          await recordCode({
            origin: code.origin,
            text: code.text,
            format: code.format,
            createdAt: Date.now(),
          });
        } catch (error) {
          logger.error('Failed to record a code in the history.', {
            error: toError(error),
          });
        }
      },
  ),
]);

const clearing = gather([$historyCleared]);

/**
 * Erase the whole history, then empty the list on screen. Rejects, and
 * leaves the list alone, if the database refuses.
 */
export const $clearHistory = seq([
  clearing,
  task(
    ([historyCleared]: ValueOf<typeof clearing>) =>
      async (): Promise<void> => {
        await clearHistory();
        historyCleared();
      },
  ),
]);

const deleting = gather([$scanDeleted]);

/**
 * Erase one scan, then drop it from the list on screen. Rejects, and
 * leaves the list alone, if the database refuses.
 */
export const $deleteCode = seq([
  deleting,
  task(
    ([scanDeleted]: ValueOf<typeof deleting>) =>
      async (id: number): Promise<void> => {
        await deleteCode(id);
        scanDeleted(id);
      },
  ),
]);

/** Whether the "clear history?" question is showing. */
export const $clearAsked = defineCell(() => false);

/** Clearing the history was asked about, or the question was put away. */
export const $clearAskedChanged = defineCommand(
  [$clearAsked],
  ([, setClearAsked]) =>
    (asked: boolean) => {
      setClearAsked(asked);
    },
);

/** The history entry whose menu is open, by id. One at a time. */
export const $entryMenu = defineCell<number | null>(() => null);

/**
 * An entry's menu opened or closed. A close only counts for the menu
 * that's showing: opening one entry's menu dismisses the last one's, and
 * that late close mustn't take the new menu with it.
 */
export const $entryMenuToggled = defineCommand(
  [$entryMenu],
  ([entryMenu, setEntryMenu]) =>
    (id: number, open: boolean) => {
      if (open) setEntryMenu(id);
      else if (entryMenu() === id) setEntryMenu(null);
    },
);
