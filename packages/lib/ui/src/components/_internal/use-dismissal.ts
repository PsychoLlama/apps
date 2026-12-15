import { type Accessor } from 'solid-js';
import { useGlobalListener } from './use-global-listener';

/**
 * What closed the window. Escape is aimed at the window itself; an
 * outside press or focus has put the user somewhere else.
 */
export type DismissalReason = 'escape' | 'outside';

/** Inputs to {@link useDismissal}. */
export interface DismissalInputs {
  /** Whether the window is open. */
  open: Accessor<boolean>;

  /**
   * What counts as inside: usually the floating root, holding the
   * trigger and the window. A window whose trigger should dismiss it,
   * such as a context menu's area, passes the window alone.
   */
  root: Accessor<HTMLElement | undefined>;

  /** Asks the owner to close. */
  dismiss: (reason: DismissalReason) => void;

  /**
   * Whether focus moving outside dismisses. Off for a window held up by
   * something focus doesn't speak for, such as the pointer resting on
   * it. A press outside still dismisses either way.
   * @default true
   */
  focusOutside?: boolean;
}

/** Listener options for the presses heard outside the window. */
const PASSIVE: AddEventListenerOptions = { passive: true };

/**
 * Closes an open floating window on Escape, a press outside it, or
 * (unless opted out) focus moving outside it. "Outside" is outside the
 * root, so given the floating root the trigger counts as inside: its
 * own handler is what toggles.
 *
 * Attached only while open, so a page of closed windows listens for
 * nothing.
 */
export const useDismissal = (inputs: DismissalInputs): void => {
  const outside = (event: Event) => {
    const root = inputs.root();

    return (
      root !== undefined &&
      event.target instanceof Node &&
      !root.contains(event.target)
    );
  };

  // Takes a getter: Solid 2 tracks on the server too, where naming a
  // global throws.
  const whileOpen = <Target>(target: Accessor<Target>) =>
    inputs.open() ? target() : undefined;

  const theWindow = () => window;
  const theDocument = () => document;

  // Heard on `window`, the last stop on the way up, so anything nearer
  // the focus that claims the key first — a tooltip, a combobox — keeps
  // it. Once taken here it's cancelled, so a dialog around the window
  // doesn't close on the same press.
  useGlobalListener(
    () => whileOpen(theWindow),
    'keydown',
    {},
    (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;

      event.preventDefault();
      inputs.dismiss('escape');
    },
  );

  // A touch that lands outside may be the start of a scroll, so it waits
  // for the click that confirms a tap. Every other pointer dismisses on
  // the press. Any new press drops a tap still waiting.
  let pendingTap = false;

  useGlobalListener(
    () => whileOpen(theDocument),
    'pointerdown',
    PASSIVE,
    (event) => {
      pendingTap = false;
      if (!outside(event)) return;

      if (event.pointerType === 'touch') pendingTap = true;
      else inputs.dismiss('outside');
    },
  );

  useGlobalListener(
    () => whileOpen(theDocument),
    'click',
    PASSIVE,
    (event) => {
      if (!pendingTap) return;

      pendingTap = false;
      if (outside(event)) inputs.dismiss('outside');
    },
  );

  // Tabbing away, or anything else that moves focus off the window and
  // its trigger.
  useGlobalListener(
    () => (inputs.focusOutside === false ? undefined : whileOpen(theDocument)),
    'focusin',
    PASSIVE,
    (event) => {
      if (outside(event)) inputs.dismiss('outside');
    },
  );
};
