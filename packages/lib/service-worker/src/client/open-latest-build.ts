/// <reference types="vite/client" />

import { createLogger, toError } from '@lib/observability';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/** How long to hold the app while asking whether there's an update. */
const CHECK_TIMEOUT = 500; // ms

/** How long to hold the app while an update downloads. */
const DOWNLOAD_TIMEOUT = 5_000; // ms

/** Set across the reload, so it can't lead to another. */
const RELOADED_KEY = '@lib/service-worker:reloaded';

/**
 * Checks for a new build before the app starts, and reloads into it if there
 * is one. Without this, opening a link shows whichever build the last visit
 * downloaded.
 *
 * Await it from the client setup module, which holds back hydration. The
 * prerendered page shows in the meantime. It must finish before the app
 * runs: a reload any later could interrupt something, like an invitation
 * that only works once.
 *
 * Gives up quickly when offline or slow. An update that misses its chance
 * keeps downloading, and the next page load gets it.
 */
export const openLatestBuild = async (
  reload = () => window.location.reload(),
): Promise<void> => {
  if (!shouldCheck()) return;

  try {
    if (!(await update(navigator.serviceWorker))) return;
  } catch (error) {
    // Offline, most likely.
    logger.debug('Update check failed.', { error: toError(error) });
    return;
  }

  logger.info('Reloading into a new build.');
  sessionStorage.setItem(RELOADED_KEY, 'true');
  reload();

  // The page is on its way out. Don't let the app start.
  await new Promise(() => {});
};

const shouldCheck = () => {
  // The dev server has no builds.
  if (import.meta.env.DEV) return false;

  // Without a controller, this page came from the network just now.
  if (!navigator.serviceWorker?.controller) return false;

  // Firefox puts a second's delay on every update check, so it would never
  // make the timeout. It updates on the next page load.
  if (navigator.userAgent.includes('Firefox/')) return false;

  const reloaded = sessionStorage.getItem(RELOADED_KEY) !== null;
  sessionStorage.removeItem(RELOADED_KEY);

  return !reloaded;
};

/** Resolves with whether a new worker took over this page. */
const update = async (container: ServiceWorkerContainer): Promise<boolean> => {
  const original = container.controller;
  const changed = new Promise<void>((resolve) => {
    container.addEventListener('controllerchange', () => resolve(), {
      once: true,
    });
  });

  const registration = await within(CHECK_TIMEOUT, checkForUpdate(container));
  if (registration === undefined) return false;

  // A small update can be active already, before this page hears about it.
  const { installing, waiting, active } = registration;
  const worker = installing ?? waiting ?? active;
  if (worker === null || worker === original) return false;

  await within(
    DOWNLOAD_TIMEOUT,
    Promise.race([changed, installFailed(worker)]),
  );

  return container.controller !== original;
};

const checkForUpdate = async (container: ServiceWorkerContainer) => {
  const registration = await container.ready;
  await registration.update();

  return registration;
};

const installFailed = (worker: ServiceWorker) =>
  new Promise<void>((resolve) => {
    worker.addEventListener('statechange', () => {
      if (worker.state === 'redundant') resolve();
    });
  });

/** Settles with `promise`, or `undefined` if it takes longer than `ms`. */
const within = <Value>(ms: number, promise: Promise<Value>) =>
  Promise.race([
    promise,
    new Promise<undefined>((resolve) => {
      setTimeout(() => resolve(undefined), ms);
    }),
  ]);
