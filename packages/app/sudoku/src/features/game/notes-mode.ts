import { defineCell, defineCommand } from '@lib/state';

/** Whether digits go in as notes instead of answers. */
export const $notesMode = defineCell(() => false);

/** The player switched notes mode on or off. */
export const $notesModeToggled = defineCommand(
  [$notesMode],
  ([, write]) =>
    () => {
      write((on) => !on);
    },
);
