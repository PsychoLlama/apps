import { style } from '@vanilla-extract/css';
import { background, black, white } from '@lib/design';

export const overlay = style({
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',

  // The fade overhangs the icon slightly, so no sliver shows at the edge.
  overflow: 'visible',
});

export const cropped = style({
  fill: background.page,
  fillOpacity: 0.8,
});

// Dark dashes over a light line, so the ring shows on any palette.
export const safeZone = style({
  fill: 'none',
  stroke: white.step12,
  strokeWidth: 0.5,
});

export const safeZoneDashes = style({
  fill: 'none',
  stroke: black.step12,
  strokeWidth: 0.5,
  strokeDasharray: '2 2',
});
