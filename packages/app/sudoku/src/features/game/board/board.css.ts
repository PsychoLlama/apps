import { style } from '@vanilla-extract/css';

/** A square, nine by nine. The cells draw the lines between them. */
export const board = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(9, minmax(0, 1fr))',
  gridTemplateRows: 'repeat(9, minmax(0, 1fr))',
  width: '100%',
  aspectRatio: '1',

  // Takes its share of the spare height. See `game`.
  marginTop: 'auto',

  // Stays square even when a phone's squares are too small for their notes.
  minHeight: 0,
});
