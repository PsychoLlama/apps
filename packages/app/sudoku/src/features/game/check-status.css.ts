import { style } from '@vanilla-extract/css';
import { space } from '@lib/design';

/** Sits in the gap over the keypad, so showing it moves nothing. */
export const status = style({
  height: space[5],
  marginBlock: `calc(${space[5]} * -1)`,
});
