import { seq, task } from '@lib/effects-next';
import { createLogger } from '@lib/observability';
import { deleteDatabase } from '@lib/holz-idb-backend/database';
import { LOGS_DATABASE } from '@lib/observability/storage';
import { $logsDeleted } from '../state/log-storage';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * Delete every log persisted on this origin, then show the notice. Logs
 * still buffered in a backend land afterward, so the archive is rarely
 * empty for long.
 */
export const $deleteLogs = seq([
  $logsDeleted,
  task((logsDeleted: () => void) => async (): Promise<void> => {
    await deleteDatabase(LOGS_DATABASE.name);
    logger.info('Logs deleted.');
    logsDeleted();
  }),
]);
