import { style } from '@vanilla-extract/css';
import { neutral, space } from '@lib/design';
import { inset } from '@kit/shell/frame.css';

/**
 * The day list, broken out of the frame's inset so rows run edge to edge.
 * The bottom keeps its inset: whatever follows the list sits beneath it.
 */
export const panel = style({
  marginBlockStart: `calc(-1 * ${inset})`,
  marginInline: `calc(-1 * ${inset})`,
});

/**
 * A day's heading, pinned while its logs scroll past beneath it. Sticky
 * offsets count from inside the scrollport's padding, so it pulls back up
 * by the inset to pin flush with the top. Entries aren't positioned, so it
 * paints over them as is.
 */
export const dayHeading = style({
  position: 'sticky',
  top: `calc(-1 * ${inset})`,
  paddingBlock: space[1],
  paddingInline: space[3],
  backgroundColor: neutral.solid[2],
  borderBottom: `1px solid ${neutral.solid[6]}`,
});
