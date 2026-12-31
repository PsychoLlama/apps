import { defineCell, defineCommand } from '@lib/state';

// Placeholders while the settings are designed. Nothing reads them but
// the settings page, and they reset when it closes.

/** Whether selecting a digit highlights every copy of it on the board. */
export const $matchingDigits = defineCell(() => true);

/** The player switched matching digits on or off. */
export const $matchingDigitsChanged = defineCommand(
  [$matchingDigits],
  ([, write]) =>
    (on: boolean) => {
      write(on);
    },
);

/** Whether the keypad counts how many of each digit are left. */
export const $remainingCounts = defineCell(() => true);

/** The player switched remaining counts on or off. */
export const $remainingCountsChanged = defineCommand(
  [$remainingCounts],
  ([, write]) =>
    (on: boolean) => {
      write(on);
    },
);

/** Whether placing a digit clears it from the notes it rules out. */
export const $noteCleanup = defineCell(() => true);

/** The player switched note cleanup on or off. */
export const $noteCleanupChanged = defineCommand(
  [$noteCleanup],
  ([, write]) =>
    (on: boolean) => {
      write(on);
    },
);
