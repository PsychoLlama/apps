/**
 * The assists, saved on this device. Each reads as a live accessor that
 * follows changes from any tab. Saving one echoes back through it.
 * Client-only.
 * @module
 */
import { task } from '@lib/effects';
import { environment, updateConfig, type Option } from '@lib/runtime-config';
import { observeOption } from '@lib/runtime-config/effects';
import { matchingDigits, noteCleanup, remainingCounts } from '../../config';

const save =
  (option: Option) =>
  (enabled: boolean): Promise<void> =>
    updateConfig(option, { [environment]: { enabled } });

/** Whether selecting a digit highlights every copy of it on the board. */
export const $matchingDigits = task(() => observeOption(matchingDigits));

/** Save whether matching digits are highlighted. */
export const $setMatchingDigits = task(() => save(matchingDigits));

/** Whether the keypad counts how many of each digit are left. */
export const $remainingCounts = task(() => observeOption(remainingCounts));

/** Save whether the keypad shows counts. */
export const $setRemainingCounts = task(() => save(remainingCounts));

/** Whether placing a digit clears it from the notes it rules out. */
export const $noteCleanup = task(() => observeOption(noteCleanup));

/** Save whether notes are cleared automatically. */
export const $setNoteCleanup = task(() => save(noteCleanup));
