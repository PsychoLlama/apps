import { style, styleVariants } from '@vanilla-extract/css';
import { background, breakpoint, space } from '@lib/design';
import { inset } from '@lib/shell/frame.css';

/**
 * The page's single column. Fills the scrolling body top to bottom so the
 * action can rest at the bottom of the screen, and caps its width so
 * lines stay readable on a wide window.
 */
export const column = style({
  flex: '1 0 auto',
  width: '100%',

  // The narrowest `Container` width (28rem), which has no token.
  maxWidth: `calc(${space[9]} * 7)`,
  marginInline: 'auto',
  '@media': {
    // With room to spare, the page stops stretching and sits as one
    // centered group: content, then its action right beneath.
    [breakpoint.sm]: {
      justifyContent: 'center',
      gap: space[6],
    },
  },
});

/** The content above the action. Takes the slack on a phone. */
const contentBase = style({
  flex: '1 0 auto',
  '@media': {
    [breakpoint.sm]: { flex: '0 0 auto' },
  },
});

/** Where the content sits in that slack. */
export const content = styleVariants({
  /** A short message, centered in the space above the action. */
  centered: [contentBase, { justifyContent: 'center' }],

  /** Content that reads top-down and may run long. */
  top: [contentBase, { justifyContent: 'flex-start' }],
});

/**
 * The page's primary action. On a phone it spans the bottom edge, within
 * thumb reach, and stays there while longer content scrolls behind it.
 * The negative margin cancels the body's bottom inset so the bar's own
 * background runs to the edge of the screen, and the padding puts that
 * inset back, plus the home-indicator clearance.
 *
 * On a wider screen it's an ordinary button under the content.
 */
const actionBase = style({
  position: 'sticky',
  bottom: `calc(-1 * ${inset})`,
  marginBottom: `calc(-1 * ${inset})`,
  paddingTop: space[4],
  paddingBottom: `calc(${inset} + env(safe-area-inset-bottom))`,
  backgroundColor: background.page,
  alignItems: 'stretch',
  '@media': {
    [breakpoint.sm]: {
      position: 'static',
      marginBottom: 0,
      paddingTop: 0,
      paddingBottom: 0,
    },
  },
});

/** Where the button sits once it stops spanning the screen. */
export const action = styleVariants({
  /** Under a centered message, centered with it. */
  centered: [
    actionBase,
    { '@media': { [breakpoint.sm]: { alignItems: 'center' } } },
  ],

  /** Under top-down content, on its leading edge. */
  top: [
    actionBase,
    { '@media': { [breakpoint.sm]: { alignItems: 'flex-start' } } },
  ],
});
