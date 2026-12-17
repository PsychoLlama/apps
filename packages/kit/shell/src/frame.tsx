import type { JSX } from '@solidjs/web';
import { Flex } from '@lib/ui';
import * as css from './frame.css';

/**
 * The shell layout frame: a viewport-pinned `<main>` that traps the page
 * scroll so a header can stay fixed at the top while a `FrameBody`
 * scrolls independently below it.
 *
 * Render it once per section — typically the route-segment layout — and let
 * each route fill it with a header (`SiteHeader`) and a `FrameBody`. The
 * header sits in normal flow above the body and stays pinned for free; the
 * body owns the overflow so the page itself never scrolls. See
 * `frame.css.ts` for why the scroll is contained here rather than on the
 * document body.
 *
 * @example
 * // Route-segment layout — the persistent frame:
 * <Frame>{props.children}</Frame>
 *
 * // Per-route view — a header over the scrolling body:
 * <>
 *   <SiteHeader trail={trail} />
 *   <FrameBody as="article">{content}</FrameBody>
 * </>
 */
export const Frame = (props: { children?: JSX.Element }) => (
  <Flex as="main" direction="column" class={css.frame}>
    {props.children}
  </Flex>
);
