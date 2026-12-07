import {
  environment,
  readEnvironment,
  updateConfig,
} from '@lib/runtime-config';
import { autoStart, openLinks } from '../../config';
import { inInstalledApp } from '../../platform/device';

/** Read whether the camera should open on its own when the app loads. */
export const readAutoStart = async (): Promise<boolean> =>
  (await readEnvironment(autoStart)).enabled;

/** Save whether the camera should open on its own when the app loads. */
export const writeAutoStart = (enabled: boolean): Promise<void> =>
  updateConfig(autoStart, { [environment]: { enabled } });

/**
 * Settle the open-links option into a yes or no. A saved choice wins;
 * without one, links open in the installed app and wait in a browser tab.
 * Client-only.
 */
export const resolveOpenLinks = (option: {
  enabled: boolean | null;
}): boolean => option.enabled ?? inInstalledApp();

/** Read whether a scanned link should open on its own. */
export const readOpenLinks = async (): Promise<boolean> =>
  resolveOpenLinks(await readEnvironment(openLinks));

/** Save whether a scanned link should open on its own. */
export const writeOpenLinks = (enabled: boolean): Promise<void> =>
  updateConfig(openLinks, { [environment]: { enabled } });
