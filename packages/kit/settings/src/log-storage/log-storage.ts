import { seq, task } from '@lib/effects';
import { deleteDatabase } from '@lib/holz-idb-backend/database';
import { createLogger } from '@lib/observability';
import { LOGS_DATABASE } from '@lib/observability/storage';
import { defineCell, defineCommand } from '@lib/state';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * Whether the notice confirming a delete is showing, live while anything
 * holds it.
 */
export const $deletedNoticeOpen = defineCell(() => false);

/** Every persisted log was deleted. Shows the notice. */
export const $logsDeleted = defineCommand(
  [$deletedNoticeOpen],
  ([, setOpen]) =>
    () =>
      setOpen(true),
);

/** Dismiss the notice confirming a delete. */
export const $closeDeletedNotice = defineCommand(
  [$deletedNoticeOpen],
  ([, setOpen]) =>
    () =>
      setOpen(false),
);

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
