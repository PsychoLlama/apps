import type { OfflineManifest } from '@dev/vite-plugin-service-worker/types';
import { assert } from '@lib/assert';
import { createLogger, toError } from '@lib/observability';
import { CACHE_LOCK, CACHE_NAME, cacheKey } from './cache';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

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
  const cache = await caches.open(CACHE_NAME);
  const assets = byCacheKey(manifest);
  const missing = await findMissing(cache, assets);

  if (!missing.length) return;

  try {
    await Promise.all(
      missing.map(async ([key, path]) => {
        await cache.put(key, await downloadAsset(path, manifest.assets[path]));
      }),
    );

    logger.info('Assets downloaded and cached.', {
      total: assets.size - missing.length,
      new: missing.length,
    });
  } catch (error) {
    logger.error('Asset download failed.', { error: toError(error) });
    throw error;
  }
};

/**
 * One path per cache key. Files that share a key have identical content, so
 * any one of their paths will do.
 */
const byCacheKey = (manifest: OfflineManifest) =>
  new Map(
    Object.keys(manifest.assets).map((path) => [
      cacheKey(manifest, path),
      path,
    ]),
  );

/** The `[key, path]` pairs not yet in the cache. */
const findMissing = async (cache: Cache, assets: Map<string, string>) => {
  const cached = await Promise.all(
    Array.from(
      assets.keys(),
      async (key) => (await cache.match(key)) !== undefined,
    ),
  );

  return Array.from(assets).filter((_entry, index) => !cached[index]);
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
