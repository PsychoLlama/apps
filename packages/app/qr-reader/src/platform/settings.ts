import {
  environment,
  readEnvironment,
  updateConfig,
} from '@lib/runtime-config';
import { autoStart } from '../config';

/** Read whether the camera should open on its own when the app loads. */
export const readAutoStart = async (): Promise<boolean> =>
  (await readEnvironment(autoStart)).enabled;

/** Save whether the camera should open on its own when the app loads. */
export const writeAutoStart = (enabled: boolean): Promise<void> =>
  updateConfig(autoStart, { [environment]: { enabled } });
