import { style } from '@vanilla-extract/css';
import {
  background,
  black,
  breakpoint,
  neutral,
  space,
  white,
} from '@lib/design';

export const stage = style({
  position: 'relative',
  flex: '1 1 auto',
  minHeight: 0,
  overflow: 'hidden',
  backgroundColor: black.step11,
});

export const canvas = style({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  cursor: 'grab',
  touchAction: 'none',
  ':active': { cursor: 'grabbing' },
});

export const status = style({
  position: 'absolute',
  left: space[5],
  bottom: space[5],
  color: white.step11,
});

/**
 * Text over the scene, with a leader line down its left edge. The stage sets
 * the height, so the line reaches the layer it names.
 */
export const label = style({
  position: 'absolute',
  top: 0,
  left: 0,
  opacity: 0,
  pointerEvents: 'none',
  whiteSpace: 'nowrap',
  color: white.step12,
  paddingLeft: space[2],
  '::before': {
    content: '',
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: white.step8,
  },
});

export const hover = style({
  position: 'absolute',
  top: 0,
  left: 0,
  visibility: 'hidden',
  pointerEvents: 'none',
  whiteSpace: 'nowrap',
  color: white.step12,
  backgroundColor: black.step11,
  padding: `${space[1]} ${space[2]}`,
});

export const details = style({
  position: 'absolute',
  left: space[4],
  bottom: space[4],
  maxWidth: '20rem',
  '@media': {
    [breakpoint.md]: { left: space[5], bottom: space[5] },
  },
});

export const controls = style({
  columnGap: space[6],
  rowGap: space[3],
  padding: `${space[3]} ${space[4]}`,
  backgroundColor: background.page,
  borderTop: `1px solid ${neutral.solid[6]}`,
});

/** Scrolls sideways on screens too narrow for every view. */
export const views = style({
  maxWidth: '100%',
  overflowX: 'auto',
});

export const slider = style({
  flex: '1 1 14rem',
});
