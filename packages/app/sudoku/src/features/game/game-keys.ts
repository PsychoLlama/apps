import { onSettled } from 'solid-js';

interface GameKeys {
  /** Fires with a digit when it's typed. */
  onDigit: (digit: number) => void;

  /** Fires on Backspace or Delete. */
  onErase: () => void;
}

/** Menus and dialogs have their own uses for the keyboard. */
const OVERLAYS = '[role="menu"], dialog';

/**
 * Plays from the keyboard while mounted, wherever focus is on the page.
 * Stays out of the way of shortcuts, menus, and dialogs.
 */
export const useGameKeys = (keys: GameKeys): void => {
  onSettled(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest(OVERLAYS)) {
        return;
      }

      if (/^[1-9]$/.test(event.key)) keys.onDigit(Number(event.key));
      else if (event.key === 'Backspace' || event.key === 'Delete') {
        keys.onErase();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  });
};
