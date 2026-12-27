/**
 * Keyed hashed files by integrity hash rather than path, so only the build
 * that cached them can find them. Drop this module once most installs have
 * activated a worker that uses the current cache.
 */
const LEGACY_CACHE_NAME = 'assets:1';

/**
 * Whether this device last ran a worker that used the old cache. Its open
 * tabs can't get their files from this worker.
 */
export const hasLegacyCache = () => caches.has(LEGACY_CACHE_NAME);

/**
 * Deletes the cache left by workers from before hashed files were keyed by
 * path. Call it from the `activate` event through `waitUntil`.
 */
export const deleteLegacyCache = () => caches.delete(LEGACY_CACHE_NAME);
