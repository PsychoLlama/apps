import { collect, pipe, reactive } from '@lib/effects';
import { createLogger, toError } from '@lib/observability';
import { createCell, defineCommand } from '@lib/state';
import {
  clearHistory,
  readHistory,
  recordScan,
  type HistoryEntry,
} from '../platform/history-db';
import type { ScanResult } from '../worker/rpc';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * Every recorded scan, newest first, read from the database when the plan
 * is first held. Client-only, since it reads IndexedDB.
 *
 * It doesn't follow the database afterwards. The one change that can
 * happen while it's on screen is a clear, which {@link $clearHistory}
 * applies here itself. Scans are recorded from the scanner, where nothing
 * holds this, so the next hold reads them fresh.
 */
export const $history = pipe([
  async () => {
    const [entries] = createCell<readonly HistoryEntry[]>(await readHistory());

    return reactive(entries);
  },
]);

/** The history was erased. */
const $historyCleared = defineCommand([$history], ([, setEntries]) => () => {
  setEntries([]);
});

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
