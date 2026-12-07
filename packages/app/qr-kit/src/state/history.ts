import { defineCell, defineCommand } from '@lib/state';

/** Whether the "clear history?" question is showing. */
export const $clearAsked = defineCell(() => false);

/** Clearing the history was asked about, or the question was put away. */
export const $clearAskedChanged = defineCommand(
  [$clearAsked],
  ([, setClearAsked]) =>
    (asked: boolean) => {
      setClearAsked(asked);
    },
);

/** The history entry whose menu is open, by id. One at a time. */
export const $entryMenu = defineCell<number | null>(() => null);

/**
 * An entry's menu opened or closed. A close only counts for the menu
 * that's showing: opening one entry's menu dismisses the last one's, and
 * that late close mustn't take the new menu with it.
 */
export const $entryMenuToggled = defineCommand(
  [$entryMenu],
  ([entryMenu, setEntryMenu]) =>
    (id: number, open: boolean) => {
      if (open) setEntryMenu(id);
      else if (entryMenu() === id) setEntryMenu(null);
    },
);
