import { style } from '@vanilla-extract/css';

/** An image, no wider than the text around it. */
export const image = style({
  display: 'inline-block',
  maxWidth: '100%',
  height: 'auto',
  verticalAlign: 'middle',
});
