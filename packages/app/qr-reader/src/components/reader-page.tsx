import { children, Show, type Component, type JSX } from 'solid-js';
import { Frame, FrameBody, type SiteHeaderCrumb } from '@lib/shell';
import { Flex } from '@lib/ui';
import { ReaderHeader } from './reader-header';
import * as css from './reader-page.css';

interface ReaderPageProps {
  /** Breadcrumb past the app's root. Empty on the home page. */
  trail?: SiteHeaderCrumb[];

  /**
   * Where the content sits when it's shorter than the screen: `centered`
   * for a brief message, `top` for content that reads top-down.
   */
  align: 'centered' | 'top';

  /** The page's content. */
  children: JSX.Element;

  /**
   * The page's primary action. Spans the bottom of the screen on a phone,
   * and sits under the content on anything wider.
   */
  action?: JSX.Element;
}

/**
 * The layout every reader page shares: the header, one capped column of
 * content, and at most one primary action anchored where a thumb finds it.
 */
export const ReaderPage: Component<ReaderPageProps> = (props) => {
  const action = children(() => props.action);

  return (
    <Frame>
      <ReaderHeader trail={props.trail} />

      <FrameBody>
        <Flex as="div" direction="column" class={css.column}>
          <Flex as="div" direction="column" class={css.content[props.align]}>
            {props.children}
          </Flex>

          <Show when={action()}>
            <Flex
              as="footer"
              direction="column"
              class={css.action[props.align]}
            >
              {action()}
            </Flex>
          </Show>
        </Flex>
      </FrameBody>
    </Frame>
  );
};
