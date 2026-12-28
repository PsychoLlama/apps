/** Every kind of item the keyboard and typeahead visit. */
const ITEM_SELECTOR =
  '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';

/** The menu's enabled items, in document order. */
export const enabledItems = (surface: HTMLElement): HTMLElement[] =>
  Array.from(surface.querySelectorAll<HTMLElement>(ITEM_SELECTOR)).filter(
    (item) => item.getAttribute('aria-disabled') !== 'true',
  );
