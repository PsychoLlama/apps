/**
 * Select styles.
 *
 * Ported from Radix UI Themes Select, at its default size and variants.
 *
 * Deviations from Radix:
 * - The highlight follows `:focus` rather than a `data-highlighted`
 *   attribute, as in the menus. Hover moves focus, so the two are the
 *   same option.
 * - The list scrolls natively. No ScrollArea.
 * - The measured layout arrives as vars on the list. Upstream writes
 *   the styles themselves onto a wrapper.
 *
 * @see https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/components/select.css
 */

import { createVar, style } from '@vanilla-extract/css';
import {
  accent,
  background,
  fontFamily,
  fontWeight,
  layer,
  neutral,
  radius,
  shadow,
  space,
  text,
  typeScale,
} from '@lib/design';
import { COLLISION_PADDING } from './overlay';

// --- Measured layout ---
// Assigned inline on the list once it's measured, in px. See
// `SelectLayout`, which these mirror.

export const listLeft = createVar();
export const listInset = createVar();
export const listMinWidth = createVar();
export const listHeight = createVar();
export const listMaxHeight = createVar();

// Width of the gutter on either side of an option's text.
const gutter = space[5];

// --- Root ---

/** The box the list positions against, exactly the trigger's size. */
export const root = style({
  display: 'inline-flex',
  verticalAlign: 'top',
});

// --- Trigger ---

/** The button showing the chosen option. */
export const trigger = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexGrow: 1,
  gap: `calc(${space[1]} * 1.5)`,
  minWidth: 0,
  height: space[6],
  paddingInline: space[3],
  borderRadius: radius[2],
  backgroundColor: background.surface,
  boxShadow: `inset 0 0 0 1px ${neutral.alpha[7]}`,
  color: text.highContrast,
  fontFamily: fontFamily.body,
  fontSize: typeScale[2].fontSize,
  fontWeight: fontWeight.regular,
  lineHeight: typeScale[2].bodyLineHeight,
  letterSpacing: typeScale[2].letterSpacing,
  textAlign: 'start',
  userSelect: 'none',
  cursor: 'default',

  selectors: {
    '&:where([aria-expanded="true"])': {
      boxShadow: `inset 0 0 0 1px ${neutral.alpha[8]}`,
    },
    '&:where(:focus-visible)': {
      outline: `2px solid ${accent.solid[8]}`,
      outlineOffset: '-1px',
    },
    '&:where(:disabled)': {
      backgroundColor: neutral.alpha[2],
      boxShadow: `inset 0 0 0 1px ${neutral.alpha[6]}`,
      color: neutral.alpha[11],
      cursor: 'not-allowed',
    },
  },

  '@media': {
    '(hover: hover)': {
      selectors: {
        '&:where(:not(:disabled):hover)': {
          boxShadow: `inset 0 0 0 1px ${neutral.alpha[8]}`,
        },
      },
    },
  },
});

/** The trigger's text: the chosen option's label, or the placeholder. */
export const value = style({
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

/** The trigger's text while nothing is chosen. */
export const placeholder = style({
  color: neutral.alpha[10],
});

/** The chevron. */
export const icon = style({
  flexShrink: 0,
  width: '1em',
  height: '1em',
  opacity: 0.9,
});

// --- Native select ---

/**
 * The form's `<select>`. Unseen rather than undisplayed, which would
 * take it out of autofill, and over the trigger, which is where the
 * browser points when it fails validation.
 */
export const native = style({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  opacity: 0,
  pointerEvents: 'none',
});

// --- List ---

/**
 * The open list, laid over the trigger. Hidden until it's measured, when
 * `data-edge` says which edge the layout pins.
 *
 * Text starts over, as on the floating window: with no portal, the list
 * inherits from wherever its trigger stands.
 */
export const list = style({
  vars: {
    [listLeft]: '0px',
    [listInset]: '0px',
    [listMinWidth]: '0px',
    [listHeight]: 'auto',
    [listMaxHeight]: 'none',
  },

  position: 'absolute',
  left: listLeft,
  display: 'flex',
  flexDirection: 'column',
  width: 'max-content',
  minWidth: listMinWidth,
  maxWidth: `calc(100vw - ${2 * COLLISION_PADDING}px)`,
  height: listHeight,
  maxHeight: listMaxHeight,
  padding: space[2],
  overflowX: 'hidden',
  overflowY: 'auto',

  // Scrolling past the end of the options stays off the page.
  overscrollBehavior: 'contain',

  borderRadius: radius[4],
  backgroundColor: background.panelSolid,
  boxShadow: shadow[5],
  outline: 'none',

  color: text.highContrast,
  fontFamily: fontFamily.body,
  fontSize: typeScale[2].fontSize,
  fontStyle: 'normal',
  fontWeight: fontWeight.regular,
  lineHeight: typeScale[2].bodyLineHeight,
  letterSpacing: typeScale[2].letterSpacing,
  textAlign: 'start',
  textIndent: 0,
  textShadow: 'none',
  textTransform: 'none',
  whiteSpace: 'nowrap',

  // AGENTS: DO NOT COPY. `z-index` is extremely dangerous and must be
  // avoided. For legitimate cases with no other option, get explicit approval
  // from the user.
  //
  // eslint-disable-next-line custom/no-z-index -- sanctioned case: a floating window, on the layer they share.
  zIndex: layer.floating,

  selectors: {
    '&:where(:not([data-edge]))': { top: 0, visibility: 'hidden' },
    '&:where([data-edge="top"])': { top: listInset },
    '&:where([data-edge="bottom"])': { bottom: listInset },
  },
});

// --- Sections ---

/** A stretch of options. Lays them out as the list does. */
export const section = style({
  display: 'flex',
  flexDirection: 'column',
});

/** The rule between two sections. */
export const separator = style({
  flexShrink: 0,
  height: '1px',
  marginBlock: space[2],
  marginInlineStart: gutter,
  marginInlineEnd: space[3],
  backgroundColor: neutral.alpha[6],
});

/** A heading over a section. Not focusable. */
export const label = style({
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  height: space[6],
  paddingInline: gutter,
  color: neutral.alpha[10],
  userSelect: 'none',
  cursor: 'default',
});

// --- Option ---

/** One choice. */
export const option = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  height: space[6],
  paddingInline: gutter,
  borderRadius: radius[2],
  outline: 'none',
  userSelect: 'none',
  cursor: 'default',

  // Keeps the list's padding in view when an option scrolls to an end.
  scrollMarginBlock: space[2],

  selectors: {
    '&:where(:focus)': {
      backgroundColor: accent.solid[9],
      color: accent.contrast,
    },
    '&:where([aria-disabled="true"])': {
      color: neutral.alpha[8],
    },
  },
});

/** An option's label. */
export const optionText = style({
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
});

/** The gutter holding the chosen option's check. */
export const indicator = style({
  position: 'absolute',
  insetInlineStart: 0,
  width: gutter,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
});

/** The check. */
export const indicatorIcon = style({
  width: '1em',
  height: '1em',
});
