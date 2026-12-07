import { collect, pipe, reactive } from '@lib/effects';
import { createLogger, toError } from '@lib/observability';
import { createCell, defineCommand } from '@lib/state';
import type { Payload } from '@crate/qr-code';
import { requestParse, type DecoderConnection } from '../decoder';
import {
  clearHistory,
  deleteScan,
  readHistory,
  recordScan,
  type HistoryEntry,
} from '../platform/history-db';
import type { ScanResult } from '../worker/rpc';
import { $decoder } from './decoder';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * A recorded scan with what it carries worked out. The payload is derived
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
 * Every recorded scan, newest first, read from the database and
 * classified when the plan is first held. Client-only, since it reads
 * IndexedDB.
 *
 * It doesn't follow the database afterwards. The changes that can
 * happen while it's on screen are a clear and a delete, which
 * {@link $clearHistory} and {@link $deleteScan} apply here themselves.
 * Scans are recorded from the scanner, where nothing holds this, so the
 * next hold reads them fresh.
 */
export const $history = pipe([
  $decoder,
  async (connection: DecoderConnection) => {
    const recorded = await readHistory();
    const [entries] = createCell<readonly HistoryItem[]>(
      await Promise.all(recorded.map((entry) => classify(connection, entry))),
    );

    return reactive(entries);
  },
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
 * Add a recognized code to the history, stamped with the current time.
 * Never rejects: history is a convenience, and a scan must still show its
 * result when storage is full, blocked, or broken. Failures are logged.
 */
export const $recordScan = pipe([
  () =>
    async (result: Pick<ScanResult, 'text' | 'format'>): Promise<void> => {
      try {
        await recordScan({
          text: result.text,
          format: result.format,
          scannedAt: Date.now(),
        });
      } catch (error) {
        logger.error('Failed to record a scan in the history.', {
          error: toError(error),
        });
      }
    },
]);

/**
 * Erase the whole history, then empty the list on screen. Rejects, and
 * leaves the list alone, if the database refuses.
 */
export const $clearHistory = collect(
  [$historyCleared],
  (historyCleared) => async (): Promise<void> => {
    await clearHistory();
    historyCleared();
  },
);

/**
 * Erase one scan, then drop it from the list on screen. Rejects, and
 * leaves the list alone, if the database refuses.
 */
export const $deleteScan = collect(
  [$scanDeleted],
  (scanDeleted) =>
    async (id: number): Promise<void> => {
      await deleteScan(id);
      scanDeleted(id);
    },
);
