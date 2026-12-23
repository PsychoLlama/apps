import { hasLegacyCache } from './legacy';

declare const self: ServiceWorkerGlobalScope;

/**
 * Activates this worker without waiting for open tabs to close. They keep
 * running the build they loaded, and their next page load gets this one.
 *
 * Call it at the end of the `install` event, once everything is cached.
 */
export const takeOver = async () => {
  // Tabs from before the current cache would lose their files. Wait for
  // them to close, this once.
  if (await hasLegacyCache()) return;

  await self.skipWaiting();
};
