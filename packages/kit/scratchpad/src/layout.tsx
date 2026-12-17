import type { JSX } from '@solidjs/web';
import { Frame } from '@kit/shell';

/**
 * The scratchpad layout: the `<main>` frame for every `/scratchpad/*`
 * route. Each route renders its own header and body inside, so the
 * breadcrumb can name the experiment in view without the layout
 * reverse-engineering the active route.
 *
 * Beneath it, `ScratchpadPage` is the index at `/scratchpad` and each
 * directory here is one work-in-progress experiment on its own route.
 */
export const ScratchpadLayout = (props: { children?: JSX.Element }) => (
  <Frame>{props.children}</Frame>
);
