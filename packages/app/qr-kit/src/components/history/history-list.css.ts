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

/** One code. */
export const row = style({
  paddingInline: inset,
  borderBottom: `1px solid ${neutral.alpha[4]}`,
  selectors: {
    '&:hover': { backgroundColor: neutral.alpha[2] },
  },
});

/**
 * The area the row's menu opens over. It would hug the link, and is
 * stretched instead so the whole row answers. Doubled to outrank the
 * width it's given.
 */
export const area = style({
  selectors: {
    '&&': { width: 'auto' },
  },
});

/**
 * The link, which is the whole entry: the kind's badge, the title, then
 * the time. The title's column is the one that gives, and `min-width: 0`
 * lets it truncate instead of widening the row.
 *
 * On a phone the time drops to a second line. With room, all three share
 * one, the time at the far end.
 *
 * A long press opens our menu, so the browser's own link preview and
 * text selection stay out of its way.
 */
export const entry = style({
  minWidth: 0,
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr)',
  alignItems: 'center',
  columnGap: space[3],
  rowGap: space[1],
  paddingBlock: space[3],
  WebkitTouchCallout: 'none',
  userSelect: 'none',
  ':focus-visible': {
    outline: `2px solid ${accent.solid[8]}`,
    outlineOffset: `calc(-1 * ${space[1]})`,
  },
  '@media': {
    [breakpoint.sm]: {
      gridTemplateColumns: 'auto minmax(0, 1fr) auto',
    },
  },
});

/** Where it came from, and when. Its own line on a phone. */
export const time = style({
  gridColumn: '1 / -1',
  '@media': {
    [breakpoint.sm]: { gridColumn: 'auto' },
  },
});
