import { style } from '@vanilla-extract/css';
import { space } from '@lib/design';

// ScrollArea claims the rail's leftover height so the whole inspector
// scrolls as one column on short viewports. `flex: 1 1 0` keeps it
// from collapsing; `minHeight: 0` is the standard flex escape so the
// inner viewport actually scrolls instead of growing the rail.
export const scroller = style({
  flex: '1 1 0',
  minHeight: 0,
});

// Vertical padding lives on the content, not the ScrollArea root, so
// the scrollbar tracks the rail edge while text stays clear of it.
// Horizontal padding is deliberately omitted here and pushed down to
// each section so the dividers between them span the full rail width.
export const panel = style({
  paddingBlock: space[3],
});

// Per-section horizontal inset. Keeping the padding on the sections —
// not the panel — lets the sibling `<Separator>`s reach edge-to-edge.
export const section = style({
  paddingInline: space[3],
});

// Randomize / Reset share the row below the pack card at equal width.
// `flex: 1 1 0` splits the row 50/50; `justifyContent: center` keeps
// each label+icon centered within its half.
export const actionButton = style({
  flex: '1 1 0',
  justifyContent: 'center',
});
