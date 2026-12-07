import { type Component } from 'solid-js';
import { useLocation } from '@solidjs/router';
import { useClientValue } from '@lib/effects/solid';
import { $autoStartScan } from '../effects';

/**
 * Starts the scanner on its own when the app opens on the home page.
 * Mount it once at the app root, outside the routes: it holds the plan
 * for the life of the app, so the check runs once per open and never
 * again on a later visit to the home page.
 *
 * Holding the plan also holds the camera session it starts, so a result
 * or an error outlives a trip to settings and back.
 */
export const ScannerSession: Component = () => {
  // Read once, on purpose. An app opened anywhere else never auto-starts,
  // or the camera would open on the first visit home.
  if (useLocation().pathname === '/') useClientValue($autoStartScan);

  return null;
};
