import type { JSX } from '@solidjs/web';
import { Flex, type HtmlBoxTag } from '@lib/ui';
import * as css from './frame.css';

/**
 * The scrolling content region beneath the header, sized to fill the rest of
 * the `Frame`. Pass `as` to pick the semantic element for the region's
 * content (`article`, `section`, …); it defaults to a neutral `div`. Holds
 * its content off the viewport edges by the `inset` gutter — a horizontally
 * scrolling child can break flush to the edges by reading that var from
 * `@kit/shell/frame.css`.
 */
export const FrameBody = (props: {
  as?: HtmlBoxTag;
  children?: JSX.Element;
}) => (
  <Flex as={props.as ?? 'div'} direction="column" class={css.body}>
    {props.children}
  </Flex>
);
