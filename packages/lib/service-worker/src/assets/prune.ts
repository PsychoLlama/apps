import type { OfflineManifest } from '@dev/vite-plugin-service-worker/types';
import { createLogger, toError } from '@lib/observability';
import { CACHE_LOCK, CACHE_NAME, cacheKey } from './cache';

declare const self: ServiceWorkerGlobalScope;

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * Deletes cached assets the manifest no longer lists, left over from
 * earlier builds. Does nothing while a tab is open, since it may be running
 * one of those builds.
 *
 * Call it from the `fetch` event of a page load, through `waitUntil`. The
 * page being loaded doesn't count as open yet, and gets the current build.
 */
export const prune = async (manifest: OfflineManifest) => {
  try {
    const tabs = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    });

    if (tabs.length) return;

    await navigator.locks.request(
      CACHE_LOCK,
      { ifAvailable: true },
      async (lock) => {
        // Unavailable means another worker is downloading. After that, its
        // files are here but only its own manifest lists them.
        if (lock === null || isUpdating()) return;

        await deleteStale(manifest);
      },
    );
  } catch (error) {
    // The next page load tries again.
    logger.warn('Pruning failed.', { error: toError(error) });
  }
};

const isUpdating = () =>
  self.registration.installing !== null || self.registration.waiting !== null;

const deleteStale = async (manifest: OfflineManifest) => {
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
