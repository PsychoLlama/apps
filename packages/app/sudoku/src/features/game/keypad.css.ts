import { style } from '@vanilla-extract/css';
import { accent, fontWeight, space, text } from '@lib/design';
import { KEY_SIZE } from './key-size';

/** Two rows of round keys, spread across the space they're given. */
export const keypad = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(5, auto)',
  justifyContent: 'space-between',
  rowGap: space[2],
});

/** One key, its digit or icon half the size of the circle. */
export const key = style({
  width: KEY_SIZE,
  height: KEY_SIZE,
  color: text.highContrast,
  fontSize: `calc(${KEY_SIZE} / 2)`,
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
    '&&&&&': { color: accent.solid[11], backgroundColor: accent.solid[5] },
  },
});

/** How many of the digit are left, midway between it and the key's edge. */
export const remaining = style({
  position: 'absolute',
  insetInline: 0,
  bottom: 0,
  fontSize: `calc(${KEY_SIZE} * 0.1875)`,
});
