import { style, styleVariants } from '@vanilla-extract/css';
import { space } from '@lib/design';
import { hatch } from '#gallery/style';

/** Where in its stage a trigger sits. */
export type StageSeat = 'top' | 'middle' | 'bottom';

/**
 * A clipped, hatched box for the list to open into, so what it does near
 * an edge is visible.
 */
const stage = style([
  hatch,
  {
    display: 'flex',
    justifyContent: 'center',
    width: '20rem',
    height: '24rem',
    padding: space[3],
    overflow: 'hidden',
  },
]);

export const seated = styleVariants({
  top: [stage, { alignItems: 'flex-start' }],
  middle: [stage, { alignItems: 'center' }],
  bottom: [stage, { alignItems: 'flex-end' }],
} satisfies Record<StageSeat, unknown>);
