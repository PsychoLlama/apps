import { onSettled } from 'solid-js';

interface GameKeys {
  /** Fires with a digit when it's typed. */
  onDigit: (digit: number) => void;

  /** Fires with how far to move, in rows and columns, on an arrow key. */
  onMove: (rows: number, columns: number) => void;

  /** Fires on Backspace or Delete. */
  onErase: () => void;
}

const ARROWS: ReadonlyMap<string, readonly [rows: number, columns: number]> =
  new Map([
    ['ArrowUp', [-1, 0]],
    ['ArrowDown', [1, 0]],
    ['ArrowLeft', [0, -1]],
    ['ArrowRight', [0, 1]],
  ]);

/** Menus and dialogs have their own uses for the keyboard. */
const OVERLAYS = '[role="menu"], dialog';

/** Where arrow keys move around the board: on it, and on the keypad. */
const ARROW_AREAS = 'section';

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

      // Elsewhere arrows scroll, or open the hint menu.
      const arrow = ARROWS.get(event.key);
      const { target } = event;
      if (
        arrow &&
        !event.shiftKey &&
        (target === document.body ||
          (target instanceof Element && target.closest(ARROW_AREAS)))
      ) {
        event.preventDefault();
        keys.onMove(...arrow);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  });
};
