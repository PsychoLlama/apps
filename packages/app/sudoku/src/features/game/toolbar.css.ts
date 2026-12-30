import { style } from '@vanilla-extract/css';
import { accent, space, text } from '@lib/design';

/** Four equal columns, as wide as the keys above. */
export const toolbar = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
});

/** One tool. As bright as the keys, but a good deal shorter. */
export const tool = style({
  position: 'relative',
  paddingBlock: `calc(${space[1]} * 1.5)`,
  color: text.highContrast,

  // Pads the touch target back out to 48px without growing the pill.
  '::after': {
    content: '""',
    position: 'absolute',
    insetInline: 0,
    insetBlock: `calc(${space[2]} * -1)`,
  },
});

/** A mode that's on, in the colors of a selected key. */
export const active = style({
  selectors: {
    // Outranks the button's own hover and press colors.
    '&&&': { color: accent.solid[11], backgroundColor: accent.solid[5] },
  },
});
