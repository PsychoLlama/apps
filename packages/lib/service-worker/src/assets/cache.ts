import type { OfflineManifest } from '@dev/vite-plugin-service-worker/types';

/** Held while adding to or deleting from the caches. */
export const CACHE_LOCK = 'assets';

/**
 * Hashed files from every build, keyed by their own path. Any worker can
 * find one from its URL alone, even if a different build shipped it.
 */
const BY_PATH_CACHE = 'assets:by-path:1';

/**
 * Files that reuse their path in every build, like HTML, keyed by integrity
 * hash. Only a manifest that lists the hash can find one.
 */
const BY_INTEGRITY_CACHE = 'assets:by-integrity:1';

/**
 * Every cache that holds assets. Builds share them without overwriting each
 * other, since a key in either one names exact content.
 */
export const CACHE_NAMES = [BY_PATH_CACHE, BY_INTEGRITY_CACHE];

/** Where a file is cached. */
export interface CacheEntry {
  cacheName: string;
  key: string;
}

/** The cache entry for a file in the manifest. */
export const entryFor = (
  manifest: OfflineManifest,
  path: string,
): CacheEntry =>
  path.startsWith(manifest.hashedDir)
    ? hashedFileEntry(path)
    : {
        cacheName: BY_INTEGRITY_CACHE,
        key: toKey(encodeURIComponent(manifest.assets[path])),
      };

/** The cache entry for a hashed file from any build. Takes a decoded path. */
export const hashedFileEntry = (path: string): CacheEntry => ({
  cacheName: BY_PATH_CACHE,
  key: toKey(path.slice(1).split('/').map(encodeURIComponent).join('/')),
});

/** Reads an entry, or `undefined` when it isn't cached. */
export const readEntry = ({ cacheName, key }: CacheEntry) =>
  caches.match(key, { cacheName });

export const writeEntry = async (
  { cacheName, key }: CacheEntry,
  response: Response,
) => {
  const cache = await caches.open(cacheName);
  await cache.put(key, response);
};

/** The Cache API only takes request URLs as keys, so make one. */
const toKey = (name: string) => new URL(`/${name}`, self.location.origin).href;
