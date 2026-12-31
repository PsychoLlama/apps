import { style } from '@vanilla-extract/css';
import { space } from '@lib/design';
import { KEY_SIZE } from './key-size';

/** As tall as the keypad's two rows of keys, so the board stays put. */
export const solved = style({
  minHeight: `calc(${KEY_SIZE} * 2 + ${space[2]})`,
});

/** As wide as the keypad. */
export const newGame = style({
  width: '100%',
});
