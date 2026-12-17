import { style } from '@vanilla-extract/css';
import { space } from '@lib/design';

export const list = style({
  listStyle: 'none',
});

/**
 * The footer is pushed to the bottom of the frame by the growing content
 * above it, but on a short viewport (or a long app list) there's nothing
 * left to push with and the source link collides with the last card. The
 * margin is the floor: a minimum gap the squeeze can never close.
 */
export const footer = style({
  marginBlockStart: space[6],
});

/**
 * The divider's rules flank a label, so they can't take a fixed width.
 * `flex-grow` splits whatever the label leaves over between them,
 * keeping the text centred at any container width.
 */
export const rule = style({
  flexGrow: 1,
});
