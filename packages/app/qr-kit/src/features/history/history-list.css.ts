import { style } from '@vanilla-extract/css';
import { breakpoint, space } from '@lib/design';

/**
 * Pulled out by a card's padding, so an entry's text lines up with the
 * heading above while its hover fill reaches past it.
 */
export const list = style({
  marginInline: `calc(-1 * ${space[3]})`,
});

/**
 * The area the entry's menu opens over. It would hug the link, and is
 * stretched instead so the whole entry answers. Doubled to outrank the
 * width it's given.
 */
export const area = style({
  selectors: {
    '&&': { width: 'auto' },
  },
});

/**
 * A long press opens our menu, so the browser's own link preview and
 * text selection stay out of its way.
 */
export const entry = style({
  WebkitTouchCallout: 'none',
  userSelect: 'none',
});

/**
 * The kind's badge, the title, then the time. The title's column is the
 * one that gives, and `minmax(0, …)` lets it truncate instead of widening
 * the entry.
 *
 * On a phone the time drops to a second line. With room, all three share
 * one, the time at the far end.
 */
export const columns = style({
  gridTemplateColumns: 'auto minmax(0, 1fr)',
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
