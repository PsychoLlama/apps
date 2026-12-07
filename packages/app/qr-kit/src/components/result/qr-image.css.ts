import { style } from '@vanilla-extract/css';
import { black, radius, space, white } from '@lib/design';

/**
 * The code's picture. Always dark on light, whatever the theme: scanners
 * expect that, and many can't read the inverse. It scales with the
 * column up to a size that's still comfortable to scan off a phone.
 */
export const image = style({
  display: 'block',
  width: '100%',
  maxWidth: `calc(${space[9]} * 4)`,
  aspectRatio: '1',
  borderRadius: radius[3],
  backgroundColor: white.step12,
  fill: black.step12,
});
