import { style, styleVariants } from '@vanilla-extract/css';
import { space } from '@lib/design';
import { hatch } from '#gallery/style';

/**
 * A clipped, hatched box for the list to open into. The list fits itself
 * inside, so the box shows the edges it's working with.
 */
const box = style([
  hatch,
  {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '14rem',
    padding: space[3],
    overflow: 'hidden',
  },
]);

/** Sized to what's being picked: all the roles fit, the time zones don't. */
export const stage = styleVariants({
  role: [box, { height: '14rem' }],
  timeZone: [box, { height: '24rem' }],
});
