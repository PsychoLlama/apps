import { seq, task } from '@lib/effects-next';
import {
  environment,
  readEnvironment,
  updateConfig,
} from '@lib/runtime-config';
import { observeOption } from '@lib/runtime-config/effects';
import { autoStart } from '../../config';

/** Read whether the camera should open on its own when the app loads. */
export const readAutoStart = async (): Promise<boolean> =>
  (await readEnvironment(autoStart)).enabled;

/** Save whether the camera should open on its own when the app loads. */
const writeAutoStart = (enabled: boolean): Promise<void> =>
  updateConfig(autoStart, { [environment]: { enabled } });

/**
 * The auto-start setting as a live accessor, with any saved choice
 * layered over the default. Changes from any tab land here, this tab's
 * own writes included.
 */
export const $autoStart = seq([task(() => observeOption(autoStart))]);

/**
 * Save whether the camera opens on its own. The write echoes back through
 * the subscription `$autoStart` holds.
 */
export const $setAutoStart = seq([task(() => writeAutoStart)]);
