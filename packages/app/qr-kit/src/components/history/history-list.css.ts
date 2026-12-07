import { style } from '@vanilla-extract/css';
import { accent, breakpoint, neutral, space } from '@lib/design';
import { inset } from '@lib/shell/frame.css';

/**
 * The list runs edge to edge. The negative margin cancels the body's
 * inset; each row puts it back as padding, so a row's hover fill and
 * divider reach the edges while its text stays in line with the heading.
 */
export const list = style({
  marginInline: `calc(-1 * ${inset})`,
});

/** One scan: its link, then its delete button. */
export const row = style({
  paddingInline: inset,
  borderBottom: `1px solid ${neutral.alpha[4]}`,
  selectors: {
    '&:hover': { backgroundColor: neutral.alpha[2] },
  },
});

/**
 * The link, which is the whole entry. It takes all the room the delete
 * button leaves, and `min-width: 0` lets long contents truncate instead
 * of pushing the button off the row.
 *
 * Stacked on a phone. With room, the contents and the time share a line.
 */
export const entry = style({
  flex: '1 1 0',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: space[1],
  paddingBlock: space[3],
  ':focus-visible': {
    outline: `2px solid ${accent.solid[8]}`,
    outlineOffset: `calc(-1 * ${space[1]})`,
  },
  '@media': {
    [breakpoint.sm]: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: space[5],
    },
  },
});

/** The time keeps its full width; the contents give way. */
export const time = style({
  flex: 'none',
});
