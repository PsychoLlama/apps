import type { OfflineManifest } from '@dev/vite-plugin-service-worker/types';
import { createLogger } from '@lib/observability';
import { CACHE_NAME, cacheKey } from './cache';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * Deletes cached assets the manifest no longer lists, left over from
 * earlier builds. Call it from the `activate` event through `waitUntil`,
 * once no page runs the old build.
 */
export const prune = async (manifest: OfflineManifest) => {
  const cache = await caches.open(CACHE_NAME);
  const current = new Set(
    Object.keys(manifest.assets).map((path) => cacheKey(manifest, path)),
  );
  const stale = (await cache.keys()).filter(
    (request) => !current.has(request.url),
  );

  if (!stale.length) return;

  await Promise.all(stale.map((request) => cache.delete(request)));
  logger.info('Stale assets deleted.', { count: stale.length });
};
