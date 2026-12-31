import { deleteDatabase } from '@holz/idb-backend/database';
import { seq, task } from '@lib/effects';
import { createLogger } from '@lib/observability';
import { LOGS_DATABASE } from '@lib/observability/storage';
import { defineCell, defineCommand } from '@lib/state';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * Whether the logs were deleted from here, live while anything holds it.
 */
export const $deleted = defineCell(() => false);

/** Every persisted log was deleted. */
export const $logsDeleted = defineCommand(
  [$deleted],
  ([, setDeleted]) =>
    () =>
      setDeleted(true),
);

/**
 * Delete every log persisted on this origin. Logs still buffered in a
 * backend land afterward, so the archive is rarely empty for long.
 */
export const $deleteLogs = seq([
  $logsDeleted,
  task((logsDeleted: () => void) => async (): Promise<void> => {
    await deleteDatabase(LOGS_DATABASE.name);
    logger.info('Logs deleted.');
    logsDeleted();
  }),
]);
