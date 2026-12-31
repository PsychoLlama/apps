import { createLogger, toError } from '@lib/observability';
import {
  pruneOverrides,
  type JsonValue,
  type Option,
} from '@lib/runtime-config';
import { filter as consoleLogFilter } from '@lib/observability/config';
import {
  lastDifficulty,
  matchingDigits,
  noteCleanup,
  remainingCounts,
} from '../../config';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * Every runtime option this origin declares, from the app or its
 * libraries. `pruneOverrides` deletes the persisted override of anything
 * this list doesn't name.
 *
 * Add an entry here whenever this app gains a `defineConfig`.
 */
const KNOWN_OPTIONS: readonly Option<JsonValue>[] = [
  consoleLogFilter,
  lastDifficulty,
  matchingDigits,
  remainingCounts,
  noteCleanup,
];

/**
 * Best-effort housekeeping, once per page load: drop overrides for options
 * that no longer exist. Runs unawaited from the app root's `onMount`.
 */
export const pruneStaleOverrides = (): void => {
  pruneOverrides(KNOWN_OPTIONS).catch((error: unknown) => {
    logger.error('Failed to prune stale config overrides.', {
      error: toError(error),
    });
  });
};
