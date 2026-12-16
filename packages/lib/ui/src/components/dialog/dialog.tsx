/**
 * Dialog component.
 *
 * Ported from Radix UI Themes Dialog, rebuilt on a native `<dialog>`
 * driven by `showModal()`. The platform supplies the modal contract —
 * top-layer promotion, the focus trap, inerting the rest of the
 * document, Escape handling, and focus restoration on close — so the
 * port is mostly styling plus the controlled-state wiring.
 *
 * Deviations from Radix:
 * - One component instead of six. Upstream's `Root` / `Trigger` /
 *   `Content` / `Title` / `Description` / `Close` compound exists to
 *   thread React context through a portal boundary; a `<dialog>` needs
 *   no portal, and the pieces that carried real API surface (title,
 *   description) are plain props here. Openers are ordinary buttons the
 *   consumer already owns, and closing is `onOpenChange(false)` — so
 *   `Trigger` and `Close` have nothing left to do.
 * - Fully controlled — `open` and `onOpenChange` are required. No
 *   `defaultOpen`, no internal signal.
 * - `title` is required. It is the dialog's accessible name, and
 *   upstream only enforces it with a dev-time console warning.
 * - Modal only. Upstream's `modal={false}` escape hatch has no native
 *   counterpart (`show()` doesn't reach the top layer), and a
 *   non-modal overlay is a popover, not a dialog.
 * - `onEscapeKeyDown` / `onPointerDownOutside` / `onInteractOutside`
 *   collapse into one `dismissal` prop. The events existed so callers
 *   could `preventDefault()` their way to a locked dialog; naming the
 *   states says that directly, and the middle one covers the case that
 *   needed two of them — keyboard dismissal without click-outside.
 * - No `container` prop. Portal targets are moot in the top layer.
 * - No scroll lock. The UA blocks interaction with the document behind
 *   a modal dialog, which is what upstream's `react-remove-scroll`
 *   dependency was emulating.
 * - Initial focus is the platform's: the first `autofocus` descendant,
 *   else the first focusable one, else the dialog itself. Upstream
 *   always focuses its content wrapper, which reliably announces the
 *   dialog but costs consumers the ability to focus a field.
 * - A `<form method="dialog">` submit still reports through
 *   `onOpenChange`, and the DOM is put back if the call site declines —
 *   but the UA has already left the top layer by then, so that one path
 *   skips the exit animation.
 * - Escape is not always refusable. It doesn't count as user activation,
 *   so repeated presses spend the document's history-action activation
 *   and the UA starts closing the element regardless — its guard against
 *   pages that trap you in a dialog. Upstream, running on a `<div>`,
 *   never meets it. Here the dialog is put straight back up without
 *   replaying its entrance, so `dismissal: 'none'` still holds and a
 *   dismissible dialog still closes only when the call site agrees.
 * - Body content mounts with the dialog and unmounts after it closes,
 *   matching upstream. A `<dialog>` would otherwise keep its subtree
 *   (and any form state in it) alive across opens.
 *
 * @see https://www.radix-ui.com/themes/docs/components/dialog
 */

import {
  Show,
  createSignal,
  createUniqueId,
  type ParentComponent,
  createEffect,
  omit,
  merge,
} from 'solid-js';
import type { JSX } from '@solidjs/web';
import Heading from '../heading/heading';
import Text from '../text/text';
import { createPresence } from '../_internal/presence';
import { testIdPropKeys, type RequiredTestIdProps } from '../../props/test-id';
import * as css from './dialog.css';

/** Panel padding and rounding on a 1–4 scale. */
export type DialogSize = 1 | 2 | 3 | 4;

/** Where the panel sits when it's shorter than the viewport. */
export type DialogAlign = 'start' | 'center';

/**
 * Which gestures ask the dialog to close: `'any'` of them, `'escape'`
 * alone, or `'none'`.
 */
export type DialogDismissal = 'any' | 'escape' | 'none';

/**
 * `Dialog` props. Renders a modal `<dialog>` filling the viewport, with
 * the panel centered inside its own scroll surface.
 */
export interface DialogProps
  extends
    RequiredTestIdProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, 'title' | 'style' | 'role'> {
  /** Whether the dialog is showing. */
  open: boolean;

  /**
   * Fires when the user asks to close — Escape, or a click outside the
   * panel. Only ever called with `false`; opening is the call site's.
   */
  onOpenChange: (open: boolean) => void;

  /** Heading at the top of the panel. Also the dialog's accessible name. */
  title: JSX.Element;

  /** Supporting copy under the title. Describes the dialog to assistive tech. */
  description?: JSX.Element;

  /** Panel padding and rounding on a 1–4 scale. @default 3 */
  size?: DialogSize;

  /** Where the panel sits when it's shorter than the viewport. @default 'center' */
  align?: DialogAlign;

  /**
   * Which gestures ask the dialog to close. `'any'` is Escape and a
   * click outside the panel, `'escape'` leaves an outside click inert,
   * and `'none'` is neither — for flows that must end in an explicit
   * choice. @default 'any'
   */
  dismissal?: DialogDismissal;

  /**
   * ARIA role. `'alertdialog'` marks the dialog an interruption
   * awaiting a decision, which assistive tech announces more
   * insistently. Reach for `AlertDialog` rather than setting this by
   * hand — the role is a promise about the whole pattern, not just the
   * announcement. @default the element's implicit `dialog`
   */
  role?: 'alertdialog';

  /** Any CSS width for the panel. @default '600px' */
  maxWidth?: string;

  /** `class` lands on the panel — the visible surface, not the overlay. */
  class?: JSX.ClassValue;

  /** Body content, rendered under the title and description. */
  children?: JSX.Element;
}

/** What `Dialog` fills in unless told otherwise. */
const DEFAULTS = {
  size: 3,
  align: 'center',
  dismissal: 'any',
} satisfies Partial<DialogProps>;

/**
 * Modal dialog. Renders a `<dialog>` in place — no portal — and
 * promotes it to the top layer while open, so it paints above the page
 * regardless of where it sits in the tree.
 */
const Dialog: ParentComponent<DialogProps> = (rawProps) => {
  const props = merge(DEFAULTS, rawProps);
  const rest = omit(
    props,
    ...testIdPropKeys,
    'open',
    'onOpenChange',
    'title',
    'description',
    'size',
    'align',
    'dismissal',
    'role',
    'maxWidth',
    'class',
    'children',
  );

  // Two routes, one prop: the keyboard route without the pointer one is
  // the only combination worth naming, so the states are ordered rather
  // than crossed.
  const escapeDismisses = () => props.dismissal !== 'none';
  const outsideDismisses = () => props.dismissal === 'any';

  const titleId = createUniqueId();
  const descriptionId = createUniqueId();

  let overlayRef: HTMLDialogElement | undefined;
  let panelRef: HTMLElement | undefined;

  // Holds `[open]` — and with it the top-layer slot — until the exit
  // animation settles. `data-state` rides out onto the overlay for the
  // stylesheet to key both directions off.
  const presence = createPresence({
    open: () => props.open,
    element: () => overlayRef,
  });

  // Bumped whenever the UA closes the element without going through the
  // effect below, so the effect gets a chance to reconcile even though
  // neither `open` nor `mounted` moved.
  const [resyncTick, setResyncTick] = createSignal(0);

  // Set while the dialog is back up after a close it didn't ask for.
  // Reopening is a fresh mount, so the entrance would otherwise replay
  // on every press; the stylesheet reads this to sit that one out. It
  // rides on the element rather than in a variable because the attribute
  // has to be in the DOM before `showModal()` makes the element render.
  const [restored, setRestored] = createSignal(false);

  createEffect(
    () => [resyncTick(), presence.mounted(), props.open] as const,
    ([, mounted, open]) => {
      const overlay = overlayRef;
      if (!overlay) return;

      if (mounted) {
        // `showModal()` throws on an already-open dialog, which is exactly
        // what a reopen mid-exit looks like: presence cancels the unmount
        // and re-runs this while `[open]` still stands. And a native close
        // the call site accepted stays closed, though presence hasn't
        // unmounted it yet.
        if (open && !overlay.open) overlay.showModal();
      } else {
        // Fully unmounted, so the next open is a real one and animates.
        setRestored(false);
        if (overlay.open) overlay.close();
      }
    },
  );

  const isInsidePanel = (target: EventTarget | null) =>
    target instanceof Node && panelRef?.contains(target) === true;

  // A close request whose `cancel` came through non-cancelable — the UA
  // is closing the element no matter what we do here. Read and reset by
  // the `close` handler, which runs in a later task.
  let forcedDismissal = false;

  // Escape (and any other UA close request) is intercepted rather than
  // obeyed: the DOM's open state is ours to set, so the dialog only ever
  // closes by way of `onOpenChange`. Escape doesn't count as user
  // activation, though, so a run of them with nothing in between spends
  // the document's history-action activation and the UA starts sending
  // `cancel` non-cancelable — a deliberate guard against pages that trap
  // you in a dialog. `close` picks the aftermath up.
  const onCancel: JSX.EventHandler<HTMLDialogElement, Event> = (event) => {
    forcedDismissal = !event.cancelable;
    event.preventDefault();
    if (escapeDismisses()) props.onOpenChange(false);
  };

  // Fires for closes the component didn't initiate: the forced dismissal
  // above, or a `<form method="dialog">` submit inside the body. The
  // element has already left the top layer by now, so the exit animation
  // is forfeit either way; what's left is making the DOM agree with
  // `open` again.
  const onClose = () => {
    const forced = forcedDismissal;
    forcedDismissal = false;

    if (!props.open) return;

    // A forced dismissal was already offered to the call site by
    // `onCancel` — or withheld, if the dialog refuses dismissal. Either
    // way `open` is still true, so the dialog goes back up. Anything
    // else is a fresh request the call site hasn't seen yet.
    if (!forced) props.onOpenChange(false);
    setRestored(true);
    setResyncTick((tick) => tick + 1);
  };

  // The overlay covers the viewport, so "outside" means outside the
  // *panel*. Both ends of the interaction have to land outside it —
  // otherwise a text selection dragged out of the panel would dismiss
  // on release.
  let pressedInsidePanel = false;

  const onPointerDown: JSX.EventHandler<HTMLDialogElement, PointerEvent> = (
    event,
  ) => {
    pressedInsidePanel = isInsidePanel(event.target);
  };

  const onClick: JSX.EventHandler<HTMLDialogElement, MouseEvent> = (event) => {
    if (!outsideDismisses()) return;
    if (pressedInsidePanel || isInsidePanel(event.target)) return;
    props.onOpenChange(false);
  };

  const panelClass = () => [css.panel, css.size[props.size], props.class];

  return (
    <dialog
      ref={(el) => {
        overlayRef = el;
      }}
      class={css.overlay}
      role={props.role}
      aria-labelledby={titleId}
      aria-describedby={
        props.description === undefined ? undefined : descriptionId
      }
      onCancel={onCancel}
      onClose={onClose}
      onPointerDown={onPointerDown}
      onClick={onClick}
      {...presence.props}
      data-restored={restored() ? '' : undefined}
    >
      <Show when={presence.mounted()}>
        <div class={css.scroll}>
          <div class={[css.scrollPadding, css.align[props.align]]}>
            <div
              {...rest}
              ref={(el) => {
                panelRef = el;
              }}
              class={panelClass()}
              style={{ 'max-width': props.maxWidth }}
              data-testid={props.testId}
            >
              <Heading
                as="h2"
                id={titleId}
                size={5}
                trim="start"
                selectable
                class={css.title}
              >
                {props.title}
              </Heading>
              <Show when={props.description !== undefined}>
                <Text
                  as="p"
                  id={descriptionId}
                  size={3}
                  selectable
                  class={css.description}
                >
                  {props.description}
                </Text>
              </Show>
              {props.children}
            </div>
          </div>
        </div>
      </Show>
    </dialog>
  );
};

export default Dialog;
