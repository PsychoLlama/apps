import { style } from '@vanilla-extract/css';
import { space } from '@lib/design';

/**
 * A switch and its text on one line. Sized to its content so the click
 * target ends where the text does.
 */
export const option = style({
  display: 'inline-flex',
  alignItems: 'center',
  alignSelf: 'flex-start',
  gap: space[3],
});
