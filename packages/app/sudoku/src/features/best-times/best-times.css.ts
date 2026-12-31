import { style } from '@vanilla-extract/css';
import { accent, fontWeight } from '@lib/design';

export const table = style({
  fontVariantNumeric: 'tabular-nums',
});

/** The row for the game that was just solved. */
export const current = style({
  color: accent.solid[11],
  backgroundColor: accent.solid[3],
  fontWeight: fontWeight.medium,
});
