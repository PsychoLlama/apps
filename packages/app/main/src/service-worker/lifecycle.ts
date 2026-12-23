import { createLogger } from '@lib/observability';
import * as assets from '@lib/service-worker/assets';

declare const self: ServiceWorkerGlobalScope;

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * The legacy worker's network-first HTML cache. Nothing reads it anymore.
 * Safe to drop once most installs have activated this worker.
 */
const LEGACY_HTML_CACHE = 'html:1';

/** Handles `install`. Pass to `waitUntil`: a rejection fails the install. */
export const install = async () => {
  const manifest = assets.getManifest();

  // Without a manifest (dev), the worker stays on the network.
  if (manifest !== undefined) await assets.download(manifest);
  await assets.takeOver();

  logger.info('Service worker installed.', {
    serveFrom: manifest === undefined ? 'network' : 'cache',
  });
};

/** Handles `activate`. Pass to `waitUntil`. */
export const activate = async () => {
  await assets.deleteLegacyCache();

  // Start serving tabs that loaded before there was a worker.
  await self.clients.claim();
  await caches.delete(LEGACY_HTML_CACHE);

  logger.info('Service worker activated.');
};

/** Handles a page load. Pass to `waitUntil`. */
export const navigate = async () => {
  const manifest = assets.getManifest();

  // Without a manifest (dev), nothing is cached.
  if (manifest !== undefined) await assets.prune(manifest);
};
