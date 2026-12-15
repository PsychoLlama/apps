import { children, Show, type Component } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { Frame, FrameBody, type SiteHeaderCrumb } from '@lib/shell';
import { Flex } from '@lib/ui';
import { ReaderHeader } from './reader-header';
import * as css from './reader-page.css';

interface ReaderPageProps {
  /** Breadcrumb past the app's root. Leave out on the home page. */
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
 * The layout the reader's home and result pages share: the header, one
 * capped column of content, and at most one primary action.
 */
export const ReaderPage: Component<ReaderPageProps> = (props) => {
  const action = children(() => props.action);

  return (
    <Frame>
      <ReaderHeader trail={props.trail} />

      <FrameBody>
        <Flex as="div" direction="column" class={css.column[props.align]}>
          <Flex as="div" direction="column" class={css.content[props.align]}>
            {props.children}
          </Flex>

          <Show when={action()}>
            <Flex as="footer" direction="column" class={css.action}>
              {action()}
            </Flex>
          </Show>
        </Flex>
      </FrameBody>
    </Frame>
  );
};
