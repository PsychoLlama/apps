import { createLogger, toError } from '@lib/observability';
import {
  pruneOverrides,
  type JsonValue,
  type Option,
} from '@lib/runtime-config';
import { filter as consoleLogFilter } from '@lib/observability/config';
import { tetherEnabled as scratchpadTetherEnabled } from '@kit/scratchpad/config';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * Every runtime option this origin declares, from any app or library.
 *
 * The whole suite ships as one origin, so all of it shares a single OPFS
 * directory of persisted overrides. `pruneOverrides` deletes whatever this
 * list doesn't name — an option missing from here loses its override the
 * next time the app loads, however faithfully its own package declares it.
 *
 * Add an entry here whenever you add a `defineConfig` anywhere.
 */
const KNOWN_OPTIONS: readonly Option<JsonValue>[] = [
  consoleLogFilter,
  scratchpadTetherEnabled,
];

/**
 * Best-effort housekeeping, once per page load: drop overrides for options
 * that no longer exist. Runs unawaited once the app root settles, which
 * keeps it off the prerender (OPFS is client-only).
 */
export const pruneStaleOverrides = (): void => {
  pruneOverrides(KNOWN_OPTIONS).catch((error: unknown) => {
    logger.error('Failed to prune stale config overrides.', {
      error: toError(error),
    });
  });
};
