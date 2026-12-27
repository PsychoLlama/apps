import type { Accessor } from 'solid-js';
import { reactive, seq, task } from '@lib/effects';
import {
  environment,
  readEnvironment,
  updateConfig,
} from '@lib/runtime-config';
import { observeOption } from '@lib/runtime-config/effects';
import { openLinks } from '../../config';

/**
 * Whether the app is running as an installed app, in its own window, and
 * not in a browser tab.
 *
 * Tests the installable `display-mode`s the manifest can resolve to. iOS
 * reports it from Safari 15.4 on; an older home-screen app reads as a
 * tab, which is the cautious answer.
 */
export const inInstalledApp = (): boolean =>
  ['standalone', 'minimal-ui', 'fullscreen'].some(
    (mode) => window.matchMedia(`(display-mode: ${mode})`).matches,
  );

/**
 * Settle the open-links option into a yes or no. A saved choice wins;
 * without one, links open in the installed app and wait in a browser tab.
 * Client-only.
 */
const resolveOpenLinks = (option: { enabled: boolean | null }): boolean =>
  option.enabled ?? inInstalledApp();

/** Read whether a scanned link should open on its own. */
const readOpenLinks = async (): Promise<boolean> =>
  resolveOpenLinks(await readEnvironment(openLinks));

/** Save whether a scanned link should open on its own. */
const writeOpenLinks = (enabled: boolean): Promise<void> =>
  updateConfig(openLinks, { [environment]: { enabled } });

/**
 * Whether scanned links open on their own, as a live accessor: the saved
 * choice, or the app's own default where none was made.
 */
export const $opensLinks = seq([
  task(() => observeOption(openLinks)),
  task((option: Accessor<{ enabled: boolean | null }>) =>
    reactive(() => resolveOpenLinks(option())),
  ),
]);

/**
 * Read, when called, whether scanned links open on their own. For work
 * that asks once and has to carry on if the setting can't be read.
 * Holding `$opensLinks` would make it wait for the setting, and fail
 * with it.
 */
export const $readOpenLinks = seq([task(() => readOpenLinks)]);

/**
 * Save whether a scanned link opens on its own. The write echoes back
 * through the subscription `$opensLinks` holds.
 */
export const $setOpenLinks = seq([task(() => writeOpenLinks)]);
