import type { OfflineManifest } from '@dev/vite-plugin-service-worker/types';
import { assert } from '@lib/assert';
import { createLogger, toError } from '@lib/observability';
import {
  CACHE_LOCK,
  entryFor,
  readEntry,
  writeEntry,
  type CacheEntry,
} from './cache';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

interface Download {
  path: string;
  entry: CacheEntry;
}

/**
 * Downloads every asset in the manifest that isn't cached yet. Call it from
 * the `install` event through `waitUntil`, so a failed download fails the
 * install and the previous worker keeps serving.
 *
 * Entries are keyed by content. Assets that didn't change between builds are
 * already cached and cost nothing.
 *
 * Holds the cache lock, so a running worker can't prune files this one has
 * found in the cache and is counting on.
 */
export const download = (manifest: OfflineManifest) =>
  navigator.locks.request(CACHE_LOCK, () => downloadMissing(manifest));

const downloadMissing = async (manifest: OfflineManifest) => {
  const downloads = listDownloads(manifest);
  const missing = await findMissing(downloads);

  if (!missing.length) return;

  try {
    await Promise.all(
      missing.map(async ({ path, entry }) => {
        await writeEntry(
          entry,
          await downloadAsset(path, manifest.assets[path]),
        );
      }),
    );

    logger.info('Assets downloaded and cached.', {
      total: downloads.length - missing.length,
      new: missing.length,
    });
  } catch (error) {
    logger.error('Asset download failed.', { error: toError(error) });
    throw error;
  }
};

/**
 * Every file to cache, by key. Files that share a key have identical
 * content, so any one of their paths will do.
 */
const listDownloads = (manifest: OfflineManifest): Download[] => {
  const downloads = Object.keys(manifest.assets).map((path) => ({
    path,
    entry: entryFor(manifest, path),
  }));

  return Array.from(
    new Map(downloads.map((item) => [item.entry.key, item])).values(),
  );
};

/** The downloads not yet in the cache. */
const findMissing = async (downloads: Download[]) => {
  const cached = await Promise.all(
    downloads.map(async ({ entry }) => (await readEntry(entry)) !== undefined),
  );

  return downloads.filter((_download, index) => !cached[index]);
};

/**
 * Fetches the asset, failing unless its bytes match the manifest.
 * `no-cache` revalidates so a stale HTTP cache copy can't fail the check.
 */
const downloadAsset = async (path: string, integrityHash: string) => {
  const response = await fetch(
    new Request(path, {
      integrity: integrityHash,
      cache: 'no-cache',
    }),
  );

  assert(response.ok, `Asset download got ${response.status} for ${path}.`);

  // Cloudflare redirects HTML files to their pretty URLs (`/index.html` to
  // `/`). Browsers refuse a redirected response for a navigation, so cache
  // a copy without the flag.
  return response.redirected ? new Response(response.body, response) : response;
};
