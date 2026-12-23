import type { OfflineManifest } from '@dev/vite-plugin-service-worker/types';

/** Held while adding to or deleting from the cache. */
export const CACHE_LOCK = 'assets';

/** Bump the version when the meaning of cached entries changes. */
export const CACHE_NAME = 'assets:2';

/**
 * The cache key for a file in the manifest. Every key names exact content,
 * so builds share one cache without overwriting each other:
 *
 * - Hashed files use their own path. Any worker can find one from its URL
 *   alone, even if a different build shipped it.
 * - Other files, like HTML, reuse their path in every build. They use
 *   their integrity hash, so only the manifest that lists it can find it.
 */
export const cacheKey = (manifest: OfflineManifest, path: string) =>
  path.startsWith(manifest.hashedDir)
    ? hashedFileKey(path)
    : toKey(encodeURIComponent(manifest.assets[path]));

/** The cache key for a hashed file from any build. Takes a decoded path. */
export const hashedFileKey = (path: string) =>
  toKey(path.slice(1).split('/').map(encodeURIComponent).join('/'));

/** The Cache API only takes request URLs as keys, so make one. */
const toKey = (name: string) => new URL(`/${name}`, self.location.origin).href;
