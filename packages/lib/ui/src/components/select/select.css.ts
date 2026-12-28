/**
 * Select styles.
 *
 * Ported from Radix UI Themes Select.
 *
 * Deviations from Radix:
 * - The highlight follows `:focus` rather than a `data-highlighted`
 *   attribute, as in the menus. Hover moves focus, so the two are the
 *   same option.
 * - The list scrolls natively. No ScrollArea.
 * - No `classic` variant.
 * - The check is `1em`, tracking the option's type step, rather than a
 *   fixed 8px / 10px.
 * - The measured layout arrives as vars on the list. Upstream writes
 *   the styles themselves onto a wrapper.
 *
 * @see https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/components/select.css
 */

import { createVar, style, styleVariants } from '@vanilla-extract/css';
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
import { marginBlockOffset, marginInlineOffset } from '../../props/margin.css';
import { COLLISION_PADDING } from './overlay';

// --- Measured layout ---
// Assigned inline on the list once it's measured, in px. See
// `SelectLayout`, which these mirror.

export const listLeft = createVar();
export const listInset = createVar();
export const listMinWidth = createVar();
export const listHeight = createVar();
export const listMaxHeight = createVar();

// --- Size ---
// Set on the list by its size, read by everything inside.

const listPadding = createVar();
const rowHeight = createVar();
const rowRadius = createVar();
const gutter = createVar();
const separatorEnd = createVar();

// --- Color ---
// Set on the root, read by the trigger and the list.

const textColor = createVar();
const focusColor = createVar();
const highlightSolid = createVar();
const highlightContrast = createVar();
const tint3 = createVar();
const tint4 = createVar();

// --- Root ---

/** The box the list positions against, exactly the trigger's size. */
export const root = style({
  display: 'inline-flex',
  verticalAlign: 'top',
});

/** Palette of a tinted trigger, and of the highlighted option. */
export const color = styleVariants({ accent, neutral }, (palette) => ({
  vars: {
    [textColor]: palette.solid[12],
    [focusColor]: palette.solid[8],
    [highlightSolid]: palette.solid[9],
    [highlightContrast]: palette.contrast,
    [tint3]: palette.alpha[3],
    [tint4]: palette.alpha[4],
  },
}));

const typeStep = (step: 1 | 2 | 3) => ({
  fontSize: typeScale[step].fontSize,
  lineHeight: typeScale[step].bodyLineHeight,
  letterSpacing: typeScale[step].letterSpacing,
});

// Half steps come from Themes, which sits between our spacing tokens.
const GHOST_PADDING = {
  1: { block: space[1], inline: space[2] },
  2: { block: space[1], inline: space[2] },
  3: { block: `calc(${space[1]} * 1.5)`, inline: space[3] },
} as const;

/** Pulls a ghost trigger's padding out of the layout, as on `Button`. */
export const ghostOffset = styleVariants(
  GHOST_PADDING,
  ({ block, inline }) => ({
    vars: { [marginBlockOffset]: block, [marginInlineOffset]: inline },
  }),
);

// --- Trigger ---

/** The button showing the chosen option. */
export const trigger = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexGrow: 1,
  minWidth: 0,
  fontFamily: fontFamily.body,
  fontWeight: fontWeight.regular,
  textAlign: 'start',
  userSelect: 'none',
  cursor: 'default',

  selectors: {
    '&:where(:focus-visible)': {
      outline: `2px solid ${accent.solid[8]}`,
      outlineOffset: '-1px',
    },
    '&:where(:disabled)': {
      cursor: 'not-allowed',
    },
  },
});

export const triggerSize = styleVariants({
  1: { ...typeStep(1), gap: space[1], borderRadius: radius[1] },
  2: {
    ...typeStep(2),
    gap: `calc(${space[1]} * 1.5)`,
    borderRadius: radius[2],
  },
  3: { ...typeStep(3), gap: space[2], borderRadius: radius[3] },
});

/** Fixed height, for every variant but ghost. */
export const triggerBox = styleVariants({
  1: { height: space[5], paddingInline: space[2] },
  2: { height: space[6], paddingInline: space[3] },
  3: { height: space[7], paddingInline: space[4] },
});

/** A ghost trigger, which is as tall as its text and padding. */
export const triggerGhostBox = styleVariants(
  GHOST_PADDING,
  ({ block, inline }) => ({ paddingBlock: block, paddingInline: inline }),
);

/** Corner radius override. */
export const triggerRadius = styleVariants({
  // eslint-disable-next-line custom/require-design-tokens -- intentional zero radius; "none" isn't a step on the scale.
  none: { borderRadius: 0 },
  small: { borderRadius: radius[1] },
  medium: { borderRadius: radius[2] },
  large: { borderRadius: radius[3] },
  full: { borderRadius: radius.full },
});

// An open trigger looks hovered.
const active = (rule: { backgroundColor: string } | { boxShadow: string }) => ({
  selectors: { '&:where([aria-expanded="true"])': rule },
  '@media': {
    '(hover: hover)': {
      selectors: { '&:where(:not(:disabled):hover)': rule },
    },
  },
});

const surfaceActive = active({
  boxShadow: `inset 0 0 0 1px ${neutral.alpha[8]}`,
});
const softActive = active({ backgroundColor: tint4 });
const ghostActive = active({ backgroundColor: tint3 });

export const triggerVariant = styleVariants({
  surface: {
    ...surfaceActive,
    backgroundColor: background.surface,
    boxShadow: `inset 0 0 0 1px ${neutral.alpha[7]}`,
    color: text.highContrast,
    selectors: {
      ...surfaceActive.selectors,
      '&:where(:disabled)': {
        backgroundColor: neutral.alpha[2],
        boxShadow: `inset 0 0 0 1px ${neutral.alpha[6]}`,
        color: neutral.alpha[11],
      },
    },
  },
  soft: {
    ...softActive,
    backgroundColor: tint3,
    color: textColor,
    selectors: {
      ...softActive.selectors,
      '&:where(:focus-visible)': { outlineColor: focusColor },
      '&:where(:disabled)': {
        backgroundColor: neutral.alpha[3],
        color: neutral.alpha[11],
      },
    },
  },
  ghost: {
    ...ghostActive,
    color: textColor,
    selectors: {
      ...ghostActive.selectors,
      '&:where(:disabled)': {
        backgroundColor: 'transparent',
        color: neutral.alpha[11],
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
  selectors: {
    [`${triggerVariant.surface} > &`]: { color: neutral.alpha[10] },
    [`:is(${triggerVariant.soft}, ${triggerVariant.ghost}) > &`]: {
      opacity: 0.6,
    },
  },
});

/** The chevron. */
export const icon = style({
  flexShrink: 0,
  width: '1em',
  height: '1em',
  selectors: {
    [`${trigger}:where(:not(${triggerVariant.ghost})) > &`]: { opacity: 0.9 },
    [`${trigger}:where(:disabled) > &`]: { color: neutral.alpha[9] },
  },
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
  padding: listPadding,
  overflowX: 'hidden',
  overflowY: 'auto',

  // Scrolling past the end of the options stays off the page.
  overscrollBehavior: 'contain',

  backgroundColor: background.panelSolid,
  boxShadow: shadow[5],
  outline: 'none',

  color: text.highContrast,
  fontFamily: fontFamily.body,
  fontStyle: 'normal',
  fontWeight: fontWeight.regular,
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

const roomyList = {
  borderRadius: radius[4],
  vars: {
    [listPadding]: space[2],
    [rowHeight]: space[6],
    [rowRadius]: radius[2],
    [gutter]: space[5],
    [separatorEnd]: space[3],
  },
};

/** Row metrics and type. Size 3 only differs from 2 in its type. */
export const listSize = styleVariants({
  1: {
    ...typeStep(1),
    borderRadius: radius[3],
    vars: {
      [listPadding]: space[1],
      [rowHeight]: space[5],
      [rowRadius]: radius[1],
      [gutter]: `calc(${space[5]} / 1.2)`,
      [separatorEnd]: space[2],
    },
  },
  2: { ...typeStep(2), ...roomyList },
  3: {
    ...typeStep(3),
    ...roomyList,
    lineHeight: typeScale[2].bodyLineHeight,
  },
});

/** How the highlighted option is painted. */
export const listVariant = styleVariants({ solid: {}, soft: {} });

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
  marginInlineEnd: separatorEnd,
  backgroundColor: neutral.alpha[6],
});

/** A heading over a section. Not focusable. */
export const label = style({
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  height: rowHeight,
  paddingInline: gutter,
  color: neutral.alpha[10],
  userSelect: 'none',
  cursor: 'default',
  selectors: {
    // Themes keeps headings a step below the largest options.
    [`${listSize[3]} &`]: {
      fontSize: typeScale[2].fontSize,
      letterSpacing: typeScale[2].letterSpacing,
    },
  },
});

// --- Option ---

/** One choice. */
export const option = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  height: rowHeight,
  paddingInline: gutter,
  borderRadius: rowRadius,
  outline: 'none',
  userSelect: 'none',
  cursor: 'default',

  // Keeps the list's padding in view when an option scrolls to an end.
  scrollMarginBlock: listPadding,

  selectors: {
    [`${listVariant.solid} &:where(:focus)`]: {
      backgroundColor: highlightSolid,
      color: highlightContrast,
    },
    [`${listVariant.soft} &:where(:focus)`]: {
      backgroundColor: tint4,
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
