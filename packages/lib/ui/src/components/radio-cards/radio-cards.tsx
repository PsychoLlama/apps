/**
 * RadioCards component.
 *
 * Ported from Radix UI Themes RadioCards. Exported as two flat
 * components — `RadioCardsRoot` and `RadioCardsItem` — composed by the
 * consumer. Each item is a `<label>` styled as a card surface that
 * wraps a visually-hidden `<input type="radio">` plus visible content;
 * clicks anywhere on the card select the option.
 *
 * Deviations from Radix:
 * - Implemented over native `<input type="radio">` rather than the
 *   primitives' `<button role="radio">`, matching `RadioGroup`. The
 *   browser handles arrow-key navigation and form submission natively
 *   when items share a `name`.
 * - Fully controlled — `value` and `onValueChange` are required. No
 *   `defaultValue`, no internal signal.
 * - Drops `asChild`. The root is locked to `<div role="radiogroup">`;
 *   each item is locked to `<label>` so the wrapping element can proxy
 *   clicks to its hidden input without an extra interaction layer.
 * - `color` accepts every semantic palette token. Drops
 *   `highContrast` (deferred deviation).
 * - Replaces upstream's responsive size/columns/gap object props with
 *   plain enum values (Vanilla Extract pre-compiles each variant; the
 *   responsive object form would defeat that and bloat the bundle).
 * - No `dir` / RTL arrow-key reversal. Native `<input type="radio">`
 *   navigates arrow keys in DOM order regardless of writing direction;
 *   matching upstream's RTL-aware roving-focus group would require
 *   reintroducing that layer.
 * - No `loop={false}` opt-out. Native browser radio nav already wraps
 *   within a `name`-grouped set, matching upstream's default
 *   `loop: true`; we don't expose a knob to disable it.
 *
 * @see https://www.radix-ui.com/themes/docs/components/radio-cards
 */

import { createSignal } from 'solid-js';
import type { ParentComponent } from 'solid-js';
import type { SpaceScale } from '@lib/design';
import clx from '@lib/classnames';
import { createEffect, defaults, omit, type JSX } from '@lib/solid-compat';
import type {
  CardsColor,
  CardsColumns,
  CardsSize,
  CardsVariant,
} from '../_internal/cards';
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
import { testIdPropKeys, type RequiredTestIdProps } from '../../props/test-id';
import {
  RadioCardsContext,
  useRadioCardsContext,
  type RadioCardsContextValue,
} from './context';
import * as css from './radio-cards.css';

/** Visual size on a 1–3 scale. */
export type RadioCardsSize = CardsSize;

/** Visual treatment. */
export type RadioCardsVariant = CardsVariant;

/** Semantic color palette for the checked outline. */
export type RadioCardsColor = CardsColor;

/** Fixed column count — overrides the auto-fit default. */
export type RadioCardsColumns = CardsColumns;

/**
 * `RadioCardsRoot` props. Renders a `<div role="radiogroup">` styled as
 * a CSS Grid and propagates shared configuration to every
 * `RadioCardsItem` inside.
 */
export interface RadioCardsRootProps
  extends
    MarginProps,
    SkeletonProps,
    RequiredTestIdProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, 'onChange' | 'role'> {
  /** Visual size on a 1–3 scale. @default 2 */
  size?: RadioCardsSize;

  /** Visual treatment. @default 'surface' */
  variant?: RadioCardsVariant;

  /**
   * Semantic palette for the checked outline and focus ring.
   * @default 'accent'
   */
  color?: RadioCardsColor;

  /**
   * Fixed column count. When omitted, the grid auto-fits items into
   * `minmax(160px, 1fr)` tracks for a responsive default.
   */
  columns?: RadioCardsColumns;

  /** Spacing between cards. @default 4 */
  gap?: SpaceScale;

  /**
   * Layout axis surfaced to assistive technology as
   * `aria-orientation`. The visual layout is independent (driven by
   * `columns` / `gap`) — this prop only declares how the group
   * presents semantically. @default 'vertical'
   */
  orientation?: 'horizontal' | 'vertical';

  /**
   * Form-submit name applied to every item. Also groups the inputs
   * for native arrow-key navigation in the browser.
   */
  name: string;

  /** Disable every item in the group. @default false */
  disabled?: boolean;

  /**
   * Mark the group as required for assistive technology. Surfaces as
   * `aria-required="true"` on the radiogroup and as the native
   * `required` attribute on every item.
   * @default false
   */
  required?: boolean;

  /**
   * Currently selected value. Pass `null` to render the group with no
   * card selected.
   */
  value: string | null;

  /** Fires when the user selects a different card. */
  onValueChange: (value: string) => void;
}

/** Group container. Owns the shared name, value, and visual config. */
export const RadioCardsRoot: ParentComponent<RadioCardsRootProps> = (
  rawProps,
) => {
  const props = defaults(rawProps, {
    size: 2,
    variant: 'surface',
    color: 'accent',
    gap: 4,
    orientation: 'vertical',
    disabled: false,
    required: false,
  });
  const rest = omit(
    props,
    ...marginPropKeys,
    ...skeletonPropKeys,
    ...testIdPropKeys,
    'size',
    'variant',
    'color',
    'columns',
    'gap',
    'orientation',
    'name',
    'disabled',
    'required',
    'value',
    'onValueChange',
    'class',
    'children',
  );

  // `useSkeleton` returns the visual class plus a `mergeProps` proxy
  // that adds `inert` / `aria-hidden` / `tabindex={-1}` while skeleton
  // is on. `inert` propagates through the subtree, so the hidden radio
  // inputs stop participating in form submission and validation while
  // the placeholder is rendered.
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const [reconcileTick, setReconcileTick] = createSignal(0);

  const ctx: RadioCardsContextValue = {
    get name() {
      return props.name;
    },
    size: () => props.size,
    variant: () => props.variant,
    color: () => props.color,
    value: () => props.value,
    disabled: () => props.disabled,
    required: () => props.required,
    reconcileTick,
    notifyChange: (next) => {
      props.onValueChange(next);
      setReconcileTick((tick) => tick + 1);
    },
  };

  const className = () =>
    clx(
      resolveMarginClasses(props),
      css.root,
      props.columns && css.columns[props.columns],
      css.gap[props.gap],
      skeletonClass(),
      props.class,
    );

  return (
    <RadioCardsContext.Provider value={ctx}>
      <div
        {...skeletonProps}
        role="radiogroup"
        aria-orientation={props.orientation}
        aria-required={props.required ? 'true' : undefined}
        // `data-disabled` (matches `RadioGroup`) rather than
        // `aria-disabled`, which isn't part of the WAI-ARIA radiogroup
        // pattern and may double-announce when every item is already
        // `disabled` natively. Consumers can style the disabled root
        // via `:where([data-disabled])`.
        data-disabled={props.disabled ? '' : undefined}
        data-testid={props.testId}
        class={className()}
      >
        {props.children}
      </div>
    </RadioCardsContext.Provider>
  );
};

/**
 * `RadioCardsItem` props. Identifies the card by `value` and renders a
 * `<label>` wrapping a hidden `<input type="radio">` plus the children
 * as visible content.
 */
export interface RadioCardsItemProps
  extends
    RequiredTestIdProps,
    Omit<
      JSX.InputHTMLAttributes<HTMLInputElement>,
      | 'type'
      | 'size'
      | 'color'
      | 'name'
      | 'value'
      | 'checked'
      | 'defaultChecked'
      | 'required'
      | 'class'
      | 'style'
      | 'children'
    > {
  /** Value submitted when this card is selected, and matched against the group's `value`. */
  value: string;

  /** Disable just this card. Combines with the group's `disabled`. */
  disabled?: boolean;

  /**
   * Override the group's `required` for this card. When omitted, the
   * card inherits the group's value. Pass `false` to opt this card
   * out of native HTML5 form validation while leaving the rest of
   * the group required.
   */
  required?: boolean;

  /**
   * `class` lands on the wrapping `<label>` (the visible card), not
   * the hidden input.
   */
  class?: string;

  /**
   * Inline style applied to the wrapping `<label>` (the visible card).
   */
  style?: JSX.CSSProperties | string;

  /** Card content. Rendered inside the wrapping `<label>`. */
  children?: JSX.Element;
}

/** A single card inside a `RadioCardsRoot`. */
export const RadioCardsItem: ParentComponent<RadioCardsItemProps> = (props) => {
  const ctx = useRadioCardsContext();
  const rest = omit(
    props,
    ...testIdPropKeys,
    'value',
    'disabled',
    'required',
    'class',
    'style',
    'children',
    'onChange',
    'onKeyDown',
  );

  const isChecked = () => ctx.value() === props.value;
  const isDisabled = () => ctx.disabled() || props.disabled === true;
  const isRequired = () => props.required ?? ctx.required();

  // Same reconcile pattern as RadioGroup — see context.ts. Native radio
  // semantics flip `.checked` on two inputs (clicked + previously
  // checked) but only fire `change` on one, and Solid's spread can
  // skip re-applying when the controlled value didn't move. A keyed
  // effect bypasses spread and writes `.checked` directly.
  let inputRef: HTMLInputElement | undefined;
  createEffect(
    () => [ctx.reconcileTick(), isChecked()] as const,
    ([, checked]) => {
      if (inputRef) inputRef.checked = checked;
    },
  );

  const onChange: JSX.ChangeEventHandler<HTMLInputElement, Event> = (event) => {
    if (typeof props.onChange === 'function') props.onChange(event);
    ctx.notifyChange(props.value);
  };

  const onKeyDown: JSX.EventHandler<HTMLInputElement, KeyboardEvent> = (
    event,
  ) => {
    if (typeof props.onKeyDown === 'function') props.onKeyDown(event);
    if (event.defaultPrevented) return;

    // Match RadioGroup: WAI-ARIA radio activation uses Space, not
    // Enter. Suppress Enter so a focused card doesn't accidentally
    // submit a wrapping form mid-selection.
    if (event.key === 'Enter') event.preventDefault();
  };

  const labelClassName = () =>
    clx(
      css.item,
      css.size[ctx.size()],
      css.variant[ctx.variant()],
      css.color[ctx.color()],
      props.class,
    );

  return (
    <label class={labelClassName()} style={props.style}>
      <input
        {...rest}
        ref={(el) => {
          inputRef = el;
        }}
        type="radio"
        name={ctx.name}
        value={props.value}
        checked={isChecked()}
        disabled={isDisabled()}
        required={isRequired()}
        class={css.input}
        data-testid={props.testId}
        onChange={onChange}
        onKeyDown={onKeyDown}
      />
      {props.children}
    </label>
  );
};
