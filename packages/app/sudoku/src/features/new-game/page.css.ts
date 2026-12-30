import { style } from '@vanilla-extract/css';
import { space } from '@lib/design';

/** Everything on the page, in the middle of the window. */
export const menu = style({
  width: '100%',

  // 20rem, which has no token.
  maxWidth: `calc(${space[9]} * 5)`,
  margin: 'auto',
});
