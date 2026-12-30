import { style } from '@vanilla-extract/css';
import { accent, text } from '@lib/design';

/** Four equal columns, as wide as the keys above. */
export const toolbar = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
});

/** One tool. As bright as the keys. */
export const tool = style({ color: text.highContrast });

/** A mode that's on, in the colors of a selected key. */
export const active = style({
  selectors: {
    // Outranks the button's own hover and press colors.
    '&&&': { color: accent.solid[11], backgroundColor: accent.solid[5] },
  },
});
