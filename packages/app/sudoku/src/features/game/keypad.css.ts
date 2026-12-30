import { style } from '@vanilla-extract/css';
import { accent, fontWeight, space, text, typeScale } from '@lib/design';

/** Centered under the board, as wide as its keys. */
export const keypad = style({ alignSelf: 'center' });

/** Two rows of round keys. Just fits the board at its narrowest. */
export const keys = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(5, auto)',
  gap: space[2],
});

/** One key, its digit or icon half the size of the circle. */
export const key = style({
  color: text.highContrast,
  fontSize: typeScale[6].fontSize,
  fontWeight: fontWeight.bold,
});

/** Anchors the count, so the digit stays centered with or without it. */
export const digit = style({
  position: 'relative',

  // Digits sit low in their line. This lifts them to the middle.
  paddingBottom: `calc(${space[1]} / 2)`,
});

/** The digit highlighted on the board, in the same colors. */
export const selected = style({
  selectors: {
    // Outranks the button's own hover and press colors.
    '&&&': { color: accent.solid[11], backgroundColor: accent.solid[5] },
  },
});

/** How many of the digit are left, midway between it and the key's edge. */
export const remaining = style({
  position: 'absolute',
  insetInline: 0,
  bottom: 0,
  fontSize: `calc(${typeScale[1].fontSize} * 0.75)`,
});
