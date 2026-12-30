import { style } from '@vanilla-extract/css';
import { accent, space, text } from '@lib/design';
import { inset } from '@kit/shell/frame.css';

/** Four equal columns, as wide as the keypad, along the page's bottom. */
export const toolbar = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
  alignSelf: 'center',
  width: `calc(${space[9]} * 4.25)`,
  marginTop: space[5],

  // Sits closer to the edge than the page's inset, but always clear of the
  // home indicator.
  marginBottom: `calc(${space[3]} + env(safe-area-inset-bottom) - ${inset})`,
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
