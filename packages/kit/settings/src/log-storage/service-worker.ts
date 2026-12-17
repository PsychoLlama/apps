import { task } from '@lib/effects';
import { createCell } from '@lib/state';

/**
 * Whether this origin has an active service worker, as a live accessor.
 * `false` until it activates, and always during SSG or where service
 * workers aren't supported. Once active, a worker stays active.
 */
export const $serviceWorkerActive = task(() => {
  const [active, setActive] = createCell(false);

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    // Never rejects: it waits for a registration with an active worker.
    void navigator.serviceWorker.ready.then(() => setActive(true));
  }

  return active;
});
