import { pipe, reactive } from '@lib/effects';
import type { Accessor } from 'solid-js';
import { observeOption } from '@lib/runtime-config/effects';
import { autoStart, openLinks } from '../config';
import {
  resolveOpenLinks,
  writeAutoStart,
  writeOpenLinks,
} from '../platform/settings';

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

/**
 * Whether scanned links open on their own, as a live accessor: the saved
 * choice, or the app's own default where none was made.
 */
export const $opensLinks = pipe([
  () => observeOption(openLinks),
  (option: Accessor<{ enabled: boolean | null }>) =>
    reactive(() => resolveOpenLinks(option())),
]);

/**
 * Save whether a scanned link opens on its own. The write echoes back
 * through the subscription `$opensLinks` holds.
 */
export const $setOpenLinks = pipe([() => writeOpenLinks]);
