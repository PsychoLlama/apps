import { style } from '@vanilla-extract/css';
import { accent, space, text } from '@lib/design';

/**
 * One tool. As bright as the keys, but a good deal shorter. Four are as
 * wide as the keypad. The width is spelled out because the tooltip around
 * it shrinks to fit.
 */
export const tool = style({
  position: 'relative',
  width: `calc(${space[9]} * 4.25 / 4)`,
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
    '&&&&&': { color: accent.solid[11], backgroundColor: accent.solid[5] },
  },
});
