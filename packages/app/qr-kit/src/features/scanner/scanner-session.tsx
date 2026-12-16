import { untrack, type Component } from 'solid-js';
import { useLocation } from '@solidjs/router';
import { useClientValue, useValue } from '@lib/effects/solid';
import { $autoStartScan, $camera } from './camera/camera';

/**
 * Holds the camera session for the life of the app. Mount it once at the
 * app root, outside the routes.
 *
 * The session has to outlive any one page: "scan again" on the result
 * page asks for the camera and then navigates home, and the request must
 * still be standing when the home page mounts. An error likewise outlives
 * a trip to settings and back.
 *
 * It also starts the scanner on its own when the app opens on the home
 * page. Held here, that check runs once per open and never again on a
 * later visit home.
 */
export const ScannerSession: Component = () => {
  useValue($camera);

  // Read once, on purpose. An app opened anywhere else never auto-starts,
  // or the camera would open on the first visit home.
  const location = useLocation();
  if (untrack(() => location.pathname) === '/') useClientValue($autoStartScan);

  return null;
};
