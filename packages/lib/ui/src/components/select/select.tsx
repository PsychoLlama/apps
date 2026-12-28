/**
 * Select component.
 *
 * Ported from Radix UI Themes Select, in its `item-aligned` position:
 * the list opens over the trigger, with the chosen option's text on top
 * of the trigger's.
 *
 * Deviations from Radix:
 * - Options are data. Upstream's `Trigger`, `Content`, and `Item` parts
 *   collapse into one component. The trigger can show the chosen label
 *   without the list ever mounting, including in static HTML.
 * - Groups draw their own separators. Upstream's are placed by hand.
 * - No `popper` position, and none of the props that tune it.
 * - No portal. The list renders next to its trigger, inline. It fits
 *   itself inside the nearest `overflow` ancestor instead of escaping it.
 * - Non-modal. Nothing outside is made inert, scroll isn't locked, and
 *   the rest of the page isn't hidden from assistive tech. A press
 *   outside closes the list and still lands where it was aimed.
 * - `value` is controlled. No `defaultValue`. Whether the list is open is
 *   the component's own business: no `open` or `onOpenChange`.
 * - An empty string is a value like any other. Nothing is chosen when
 *   `value` matches no option.
 * - The list is named by its trigger. Upstream leaves it unnamed.
 * - `aria-selected` marks the chosen option whether or not it has focus.
 *   Upstream only sets it while focused.
 * - Near an edge, the list keeps five rows and its own padding in view.
 *   Upstream leaves the padding out, so a five-option list scrolls.
 * - The hidden `<select>` behind form support renders when there's a
 *   `name` or `required`, rather than whenever there's a form around it.
 *   It hands focus to the trigger, so a field that fails validation is
 *   one you can see.
 * - Resetting a form keeps the value, which belongs to the caller.
 * - One `color` for the trigger and the list, limited to `accent` or
 *   `neutral` as in the menus. The list's variant is `listVariant`.
 * - No `classic` or `ghost-offset` variant.
 * - No scroll buttons, as in Themes.
 * - No `dir`, so no right-to-left.
 * - Deferred: `highContrast` styling.
 *
 * @see https://www.radix-ui.com/themes/docs/components/select
 * @see https://github.com/radix-ui/primitives/blob/main/packages/react/select/src/select.tsx
 */

import {
  Show,
  createMemo,
  createSignal,
  createUniqueId,
  merge,
  omit,
} from 'solid-js';
import type { JSX } from '@solidjs/web';
import IconChevronDown from 'virtual:icons/mdi/chevron-down';
import {
  marginPropKeys,
  resolveMarginClasses,
  type MarginProps,
} from '../../props/margin';
import {
  skeletonPropKeys,
  useSkeleton,
  type SkeletonProps,
} from '../../props/skeleton';
import { type RequiredTestIdProps } from '../../props/test-id';
import { FloatingRoot } from '../_internal/floating-ui';
import { NO_SCROLL, nextTypeaheadMatch } from '../_internal/list-navigation';
import { createTypeahead } from '../_internal/typeahead';
import { useDismissal } from '../_internal/use-dismissal';
import { useGlobalListener } from '../_internal/use-global-listener';
import { SelectList, type SelectListVariant, type SelectSize } from './list';
import { NativeSelect, type NativeSelectAttributes } from './native';
import { flattenEntries, type SelectEntry } from './options';
import * as css from './select.css';

export {
  type SelectEntry,
  type SelectOption,
  type SelectOptionGroup,
} from './options';

export { type SelectListVariant, type SelectSize } from './list';

/** Visual treatment of the trigger. */
export type SelectVariant = 'surface' | 'soft' | 'ghost';

/** Palette of a tinted trigger, and of the highlighted option. */
export type SelectColor = 'accent' | 'neutral';

/** Corner rounding of the trigger. */
export type SelectRadius = 'none' | 'small' | 'medium' | 'large' | 'full';

/** The trigger's own semantics and handlers, which aren't the caller's. */
type OwnedAttribute =
  | 'role'
  | 'type'
  | 'value'
  | keyof NativeSelectAttributes
  | 'children'
  | 'color'
  | 'onChange'
  | 'onClick'
  | 'onclick'
  | 'onPointerDown'
  | 'onpointerdown'
  | 'onkeydown'
  | 'onKeyUp'
  | 'onkeyup';

/**
 * `Select` props. Native attributes land on the trigger, so `id` and
 * `aria-label` name the control.
 */
export interface SelectProps<Value extends string = string>
  extends
    MarginProps,
    SkeletonProps,
    RequiredTestIdProps,
    Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, OwnedAttribute> {
  /**
   * The choices, in order. Nest some under `options` to group them, with
   * a `label` for a heading. A rule sets each group apart.
   */
  options: ReadonlyArray<SelectEntry<Value>>;

  /** Value of the chosen option. `undefined` shows the placeholder. */
  value: Value | undefined;

  /** Fires with an option's value when a different one is chosen. */
  onValueChange: (value: Value) => void;

  /** Text shown while nothing is chosen. */
  placeholder?: string;

  /**
   * Keeps the list from opening, and the value out of a form.
   * @default false
   */
  disabled?: boolean;

  /** Name the value is submitted under. Without one, it isn't. */
  name?: string;

  /** Id of the form it belongs to, when that isn't an ancestor. */
  form?: string;

  /** Stops the form from submitting until something is chosen. */
  required?: boolean;

  /** What the browser may fill it in with, as on a native field. */
  autocomplete?: NativeSelectAttributes['autocomplete'];

  /** Metrics and type on a 1–3 scale. @default 2 */
  size?: SelectSize;

  /** Visual treatment of the trigger. @default 'surface' */
  variant?: SelectVariant;

  /** How the highlighted option is painted. @default 'solid' */
  listVariant?: SelectListVariant;

  /**
   * Palette of the highlighted option, and of a `soft` or `ghost`
   * trigger. A `surface` trigger is always neutral.
   * @default 'accent'
   */
  color?: SelectColor;

  /** Corner rounding of the trigger. Defaults to one that suits its size. */
  radius?: SelectRadius;

  /**
   * Class merged onto the box around the trigger. The trigger fills it,
   * so this is where a width goes.
   */
  class?: JSX.ClassValue;
}

/**
 * How far the mouse travels, in px, before letting go counts as a
 * choice. The list opens under the pointer, so without this a plain
 * click would choose whatever it opened onto.
 */
const DRAG_THRESHOLD = 10;

/** What `Select` fills in unless told otherwise. */
const DEFAULTS = {
  size: 2,
  variant: 'surface',
  listVariant: 'solid',
  color: 'accent',
} satisfies Partial<SelectProps>;

/** Picks one value from a list that opens over its trigger. */
const Select = <Value extends string>(rawProps: SelectProps<Value>) => {
  const props = merge(DEFAULTS, rawProps);
  const rest = omit(
    props,
    ...marginPropKeys,
    ...skeletonPropKeys,
    'size',
    'variant',
    'listVariant',
    'color',
    'radius',
    'options',
    'value',
    'onValueChange',
    'placeholder',
    'disabled',
    'name',
    'form',
    'required',
    'autocomplete',
    'class',
    'id',
    'onKeyDown',
    'ref',
    'testId',
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  // A label can still press an inert button, so loading disables it too.
  const disabled = () => props.skeleton || props.disabled;

  const [root, setRoot] = createSignal<HTMLElement>();
  const [trigger, setTrigger] = createSignal<HTMLButtonElement>();
  const [valueText, setValueText] = createSignal<HTMLElement>();
  const [open, setOpen] = createSignal(false);

  const fallbackId = createUniqueId();
  const listId = createUniqueId();
  const triggerId = () => props.id || fallbackId;

  /** Every option in order, whatever groups they came in. */
  const options = createMemo(() => flattenEntries(props.options));

  const chosen = () => options().find((option) => option.value === props.value);

  /** Open, given something to show. */
  const show = () => {
    if (options().length > 0) setOpen(true);
  };

  /** Close with focus back on the trigger. */
  const close = () => {
    setOpen(false);
    trigger()?.focus(NO_SCROLL);
  };

  const toggle = () => {
    if (open()) close();
    else show();
  };

  const choose = (index: number) => {
    const { value } = options()[index];

    close();
    if (value !== props.value) props.onValueChange(value);
  };

  useDismissal({
    open,
    root,
    dismiss: (reason) => {
      // Outside, focus belongs to whatever was pressed.
      if (reason === 'outside') setOpen(false);
      else close();
    },
  });

  // The list is measured against the window it opened in.
  const whileOpen = () => (open() ? window : undefined);
  useGlobalListener(whileOpen, 'resize', {}, close);
  useGlobalListener(whileOpen, 'blur', {}, close);

  // --- Press, drag, release ---

  // Where the mouse went down on the trigger, until it comes back up.
  // The press has already done its work by then, so it also marks the
  // click that follows as spent.
  const [press, setPress] = createSignal<{ x: number; y: number }>();

  useGlobalListener(
    () => (press() ? document : undefined),
    'pointerup',
    {},
    (event) => {
      const from = press();
      const target = event.target as Element;

      // Released on the trigger, a click follows and clears the press.
      if (!trigger()?.contains(target)) setPress(undefined);
      if (!from || !open()) return;

      const dragged =
        Math.abs(event.clientX - from.x) > DRAG_THRESHOLD ||
        Math.abs(event.clientY - from.y) > DRAG_THRESHOLD;
      if (!dragged) return;

      const list = document.getElementById(listId);
      if (!list?.contains(target)) close();
      else target.closest<HTMLElement>('[role="option"]')?.click();
    },
  );

  const onPointerDown = (event: PointerEvent) => {
    // Touch and pen wait for the click, since a press may be the start of
    // a scroll. Disabled buttons still hear pointer events.
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if (trigger()?.matches(':disabled')) return;

    setPress({ x: event.clientX, y: event.clientY });

    // A ctrl-click is a right click on macOS.
    if (event.ctrlKey) return;

    // With no list to take focus, the trigger gets it as usual.
    if (options().length === 0) return;

    // Keeps focus off the trigger, so the list takes it unopposed.
    event.preventDefault();
    toggle();
  };

  // Everything that isn't a mouse or a key: taps, a label, or assistive
  // tech.
  const onClick = () => {
    if (press()) setPress(undefined);
    else toggle();
  };

  // --- Keyboard ---

  const typeahead = createTypeahead();

  // Typing at a closed select changes its value in place, as natively.
  const search = (key: string) => {
    const enabled = options().filter((option) => !option.disabled);
    const match = nextTypeaheadMatch(
      enabled.map((option) => option.label),
      typeahead.push(key),
      enabled.findIndex((option) => option.value === props.value),
    );

    if (match !== undefined) props.onValueChange(enabled[match].value);
  };

  const onKeyDown: JSX.EventHandler<HTMLButtonElement, KeyboardEvent> = (
    event,
  ) => {
    if (typeof props.onKeyDown === 'function') props.onKeyDown(event);
    if (event.defaultPrevented) return;

    const modified = event.ctrlKey || event.altKey || event.metaKey;
    const pressing =
      event.key === 'Enter' || (event.key === ' ' && !typeahead.active());

    if (pressing) {
      // The key that chose an option may still be held down.
      if (!event.repeat) toggle();
      typeahead.reset();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      show();
      typeahead.reset();
    } else if (event.key.length === 1 && !modified) {
      search(event.key);
    } else return;

    event.preventDefault();
  };

  return (
    <FloatingRoot
      ref={setRoot}
      display="inline"
      class={[
        resolveMarginClasses(props),
        css.root,
        css.color[props.color],
        props.variant === 'ghost' && css.ghostOffset[props.size],
        props.class,
      ]}
      // Inside a `<label>`, a click on the list would go on to press the
      // trigger. So would the click that opened it: the list is under the
      // pointer by the time the button comes up.
      onClick={(event) => event.preventDefault()}
    >
      <button
        {...skeletonProps}
        ref={(element) => {
          setTrigger(element);
          if (typeof props.ref === 'function') props.ref(element);
        }}
        id={triggerId()}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-autocomplete="none"
        aria-required={props.required ? 'true' : undefined}
        aria-expanded={open() ? 'true' : 'false'}
        aria-controls={open() ? listId : undefined}
        disabled={disabled()}
        class={[
          css.trigger,
          css.triggerSize[props.size],
          props.variant === 'ghost'
            ? css.triggerGhostBox[props.size]
            : css.triggerBox[props.size],
          css.triggerVariant[props.variant],
          props.radius && css.triggerRadius[props.radius],
          skeletonClass(),
        ]}
        data-testid={props.testId}
        onPointerDown={onPointerDown}
        onClick={onClick}
        onKeyDown={onKeyDown}
        // Space has already done its work on the way down. Firefox would
        // click on the way up regardless.
        onKeyUp={(event) => {
          if (event.key === ' ') event.preventDefault();
        }}
      >
        <span
          ref={setValueText}
          class={[css.value, !chosen() && css.placeholder]}
        >
          {chosen()?.label ?? props.placeholder}
        </span>
        <IconChevronDown class={css.icon} aria-hidden="true" />
      </button>

      <Show when={props.name !== undefined || props.required}>
        <NativeSelect
          name={props.name}
          form={props.form}
          required={props.required}
          disabled={disabled()}
          autocomplete={props.autocomplete}
          options={options()}
          value={props.value}
          onFill={(index) => props.onValueChange(options()[index].value)}
          onFocus={() => trigger()?.focus()}
        />
      </Show>

      <Show when={open()}>
        <SelectList
          id={listId}
          testId={`${props.testId}-list`}
          labelledBy={triggerId()}
          entries={props.options}
          options={options()}
          value={props.value}
          size={props.size}
          variant={props.listVariant}
          trigger={trigger}
          valueText={valueText}
          onChoose={choose}
        />
      </Show>
    </FloatingRoot>
  );
};

export default Select;
