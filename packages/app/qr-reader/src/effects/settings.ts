import { pipe } from '@lib/effects';
import { observeOption } from '@lib/runtime-config/effects';
import { autoStart } from '../config';
import { writeAutoStart } from '../platform/settings';

/**
 * The auto-start setting as a live accessor, with any saved choice
 * layered over the default. Changes from any tab land here, this tab's
 * own writes included.
 */
export const $autoStart = pipe([() => observeOption(autoStart)]);

/**
 * Save whether the camera opens on its own. The write echoes back through
 * the subscription `$autoStart` holds.
 */
export const $setAutoStart = pipe([() => writeAutoStart]);
