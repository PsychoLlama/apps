import { style } from '@vanilla-extract/css';

/** Struck-out text. */
export const deleted = style({
  textDecorationLine: 'line-through',
});

/** An image, no wider than the text around it. */
export const image = style({
  display: 'inline-block',
  maxWidth: '100%',
  verticalAlign: 'middle',
  selectors: {
    '&:not([height])': { height: 'auto' },
  },
});
