/**
 * TextArea component.
 *
 * Ported from Radix UI Themes TextArea. Deviations:
 * - No `color` prop. `soft` matches Radix's `color="gray"` rather than
 *   the theme accent.
 * - No `full` radius. A pill-shaped multi-line box clips its content.
 * - Locks to `<textarea>`. The wrapping `<div>` carries padding and
 *   the resize handle; the textarea itself has `resize: none`.
 *
 * @see https://www.radix-ui.com/themes/docs/components/text-area
 */

import { type Component, omit, merge } from 'solid-js';
import type { JSX } from '@solidjs/web';
import {
  marginPropKeys,
  resolveMarginClasses,
  type MarginProps,
} from '../../props/margin';
import { type RequiredInputHintProps } from '../../props/input-hints';
import {
  type SkeletonProps,
  skeletonPropKeys,
  resolveSkeletonClass,
  resolveSkeletonAttrs,
} from '../../props/skeleton';
import { testIdPropKeys, type RequiredTestIdProps } from '../../props/test-id';
import * as css from './text-area.css';

/** Visual size on a 1–3 scale. */
export type TextAreaSize = 1 | 2 | 3;

/** Visual treatment. */
export type TextAreaVariant = 'classic' | 'surface' | 'soft';

/** Corner rounding. */
export type TextAreaRadius = 'none' | 'small' | 'medium' | 'large';

/** Resize handle behavior. */
export type TextAreaResize = 'none' | 'vertical' | 'horizontal' | 'both';

/**
 * `TextArea` props. Surfaces every native `<textarea>` attribute apart
 * from `color` (collides with our prop scheme) and `onPointerDown`
 * (overridden so it fires for clicks on the entire wrapper, not only
 * the inner textarea — call `event.preventDefault()` to suppress the
 * built-in focus delegation). Platform-hint attributes (`autocomplete`,
 * `autocapitalize`, `enterkeyhint`) are required via
 * `RequiredInputHintProps` to force a conscious choice — pass
 * `undefined` if no preset applies. `enterkeyhint` is included
 * because chat-style textareas legitimately want `'send'`.
 */
export interface TextAreaProps
  extends
    MarginProps,
    SkeletonProps,
    RequiredTestIdProps,
    RequiredInputHintProps,
    Omit<
      JSX.TextareaHTMLAttributes<HTMLTextAreaElement>,
      | 'color'
      | 'onPointerDown'
      | 'autocomplete'
      | 'autocapitalize'
      | 'enterkeyhint'
    > {
  /** Visual size on a 1–3 scale. @default 2 */
  size?: TextAreaSize;

  /** Visual treatment. @default 'surface' */
  variant?: TextAreaVariant;

  /** Corner rounding. @default 'medium' */
  radius?: TextAreaRadius;

  /**
   * Resize handle behavior. Defaults to `'none'` (matching Radix);
   * pass another value to opt back into a resize handle.
   * @default 'none'
   */
  resize?: TextAreaResize;

  /**
   * Fires for pointerdown anywhere on the wrapper (including the
   * padding around the textarea). Call `preventDefault()` to skip
   * the built-in click-to-focus delegation.
   */
  onPointerDown?: JSX.EventHandlerUnion<HTMLDivElement, PointerEvent>;
}

/** What `TextArea` fills in unless told otherwise. */
const DEFAULTS = {
  size: 2,
  variant: 'surface',
  radius: 'medium',
  resize: 'none',
} satisfies Partial<TextAreaProps>;

/**
 * Multi-line text input. Renders a wrapping `<div>` plus an inner
 * `<textarea>`. The wrapper owns resize, so dragging the handle
 * reshapes the entire visual surface (including padding), matching
 * Radix.
 */
const TextArea: Component<TextAreaProps> = (rawProps) => {
  const props = merge(DEFAULTS, rawProps);
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    'size',
    'variant',
    'radius',
    'resize',
    'class',
    'onPointerDown',
    ...skeletonPropKeys,
  );

  // Padding lives on the wrapper so the resize handle reshapes the
  // entire surface — but `<div>` doesn't propagate click-to-focus the
  // way `<label for=>` does, so without delegation a click on the
  // padding would do nothing.
  const onPointerDown: JSX.EventHandler<HTMLDivElement, PointerEvent> = (
    event,
  ) => {
    if (typeof props.onPointerDown === 'function') props.onPointerDown(event);
    if (event.defaultPrevented) return;
    const textarea = event.currentTarget.querySelector('textarea');
    if (!textarea || textarea.disabled || textarea.readOnly) return;

    // Clicks on the textarea itself (or on intrinsically interactive
    // descendants, if a future iteration adds slots) keep their own
    // focus semantics.
    if (event.target.closest('textarea, input, button, a, select')) return;

    requestAnimationFrame(() => {
      if (textarea.contains(document.activeElement)) return;
      textarea.focus();
      const cursor = textarea.value.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const className = () => [
    resolveMarginClasses(props),
    css.root,
    css.size[props.size],
    css.variant[props.variant],
    css.radiusVariant[props.radius],
    css.resize[props.resize],
    resolveSkeletonClass(props),
    props.class,
  ];

  const wrapperAttrs = () => resolveSkeletonAttrs(props);

  return (
    <div
      class={className()}
      data-testid={props.testId}
      onPointerDown={onPointerDown}
      {...wrapperAttrs()}
    >
      {/* Wrapper `inert` hides the textarea from the user, but the
       * textarea still submits, validates, and contributes to
       * FormData unless `disabled`. Force-disable while skeleton is
       * on so a loading field can't block submit on a `required`
       * rule or post placeholder text. */}
      <textarea
        {...rest}
        class={css.input}
        disabled={props.skeleton ? true : rest.disabled}
      />
    </div>
  );
};

export default TextArea;
