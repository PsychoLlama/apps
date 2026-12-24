import { createLogger } from '@lib/observability';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * Warns when the back/forward cache restores this page after a new service
 * worker took over. The page's own build may have been pruned while it was
 * away, so routes it hasn't loaded yet could fail.
 *
 * Only logs, to learn whether it ever happens.
 */
// TODO: Remove this if the warning hasn't shown up in practice after a while.
export const watchForStaleRestore = () => {
  const { serviceWorker } = navigator;
  let original = serviceWorker.controller;

  // A first visit starts without a worker and gets one later.
  serviceWorker.addEventListener('controllerchange', () => {
    original ??= serviceWorker.controller;
  });

  window.addEventListener('pageshow', (event) => {
    if (!event.persisted || serviceWorker.controller === original) return;

    logger.warn('Page restored after a new service worker took over.');
  });
};
