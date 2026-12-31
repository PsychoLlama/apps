import { style } from '@vanilla-extract/css';
import { breakpoint, space } from '@lib/design';
import { inset } from '@kit/shell/frame.css';

/**
 * A row of tools, along the page's bottom. Spread across a phone, and
 * centered on anything larger.
 */
export const toolbar = style({
  justifyContent: 'space-around',
  '@media': {
    [breakpoint.xs]: { alignSelf: 'center' },
  },
  marginTop: space[5],

  // Sits closer to the edge than the page's inset, but always clear of the
  // home indicator.
  marginBottom: `calc(${space[3]} + env(safe-area-inset-bottom) - ${inset})`,
});
