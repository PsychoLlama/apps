import type { OfflineManifest } from '@dev/vite-plugin-service-worker/types';
import { createLogger, toError } from '@lib/observability';
import { CACHE_LOCK, CACHE_NAMES, entryFor } from './cache';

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
  const current = new Set(
    Object.keys(manifest.assets).map((path) => entryFor(manifest, path).key),
  );
  const counts = await Promise.all(
    CACHE_NAMES.map((cacheName) => deleteUnlisted(cacheName, current)),
  );
  const count = counts.reduce((total, deleted) => total + deleted, 0);

  if (count) logger.info('Stale assets deleted.', { count });
};

/** Deletes entries outside the set, resolving with how many there were. */
const deleteUnlisted = async (cacheName: string, keep: Set<string>) => {
  const cache = await caches.open(cacheName);
  const stale = (await cache.keys()).filter(
    (request) => !keep.has(request.url),
  );

  await Promise.all(stale.map((request) => cache.delete(request)));

  return stale.length;
};
