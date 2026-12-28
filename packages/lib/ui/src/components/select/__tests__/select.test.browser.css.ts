/** Fixtures for the browser tests. */

import { style } from '@vanilla-extract/css';

/** Clear of every edge, so the list has room to line up. */
export const stage = style({
  position: 'fixed',
  top: '40%',
  left: '40%',
});

/** The bottom right corner, out from under the open list. */
export const outside = style({
  position: 'fixed',
  bottom: 0,
  right: 0,
});

/** A box that clips, too short for a long list. */
export const clip = style({
  position: 'fixed',
  top: '10%',
  left: '20%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '20rem',
  height: '16rem',
  overflow: 'hidden',
});
