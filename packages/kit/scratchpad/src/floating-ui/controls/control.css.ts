import { style } from '@vanilla-extract/css';
import { text } from '@lib/design';

/** Keeps a number field to roughly the digits it will ever hold. */
export const numberControl = style({
  maxWidth: '10rem',
});

/** Sets a control's explanatory note back from its label. */
export const hint = style({
  color: text.lowContrast,
});
