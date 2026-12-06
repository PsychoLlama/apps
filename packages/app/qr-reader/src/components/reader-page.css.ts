import { style, styleVariants } from '@vanilla-extract/css';
import { background, breakpoint, space } from '@lib/design';
import { inset } from '@lib/shell/frame.css';

// Fills the scrolling body top to bottom so the action can rest at the
// bottom of the screen, and caps its width so lines stay readable.
const columnBase = style({
  flex: '1 0 auto',
  width: '100%',

  // The narrowest `Container` width (28rem), which has no token.
  maxWidth: `calc(${space[9]} * 7)`,
  marginInline: 'auto',
});

/** The page's single column. */
export const column = styleVariants({
  /**
   * A short message. With room to spare it stops stretching and sits in
   * the middle of the window as one group: the message, then its action.
   */
  centered: [
    columnBase,
    {
      '@media': {
        [breakpoint.sm]: { justifyContent: 'center', gap: space[5] },
      },
    },
  ],

  /** Content that reads top-down and may run long. */
  top: [columnBase],
});

/** The content above the action. Takes the slack on a phone. */
export const content = styleVariants({
  /** Centered in the space above the action. */
  centered: {
    flex: '1 0 auto',
    justifyContent: 'center',
    '@media': {
      [breakpoint.sm]: { flex: '0 0 auto' },
    },
  },

  /** Starts at the top. */
  top: { flex: '1 0 auto' },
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
export const action = style({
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
      alignItems: 'center',
    },
  },
});
