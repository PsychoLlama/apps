import { style } from '@vanilla-extract/css';
import { space } from '@lib/design';

/** As tall as the keypad's two rows of keys, so the board stays put. */
export const solved = style({
  minHeight: `calc(${space[8]} * 2 + ${space[2]})`,
});
