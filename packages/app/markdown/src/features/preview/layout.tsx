import {
  Match,
  Show,
  Switch,
  type Component,
  type ParentProps,
} from 'solid-js';
import { useClientValue, useValue } from '@lib/effects/solid';
import { Frame, FrameBody } from '@kit/shell';
import { Text } from '@lib/ui';
import { MarkdownHeader } from '../../layout/markdown-header';
import { DocumentSkeleton } from './document-skeleton';
import { PreviewNotice } from './preview-notice';
import { $preview, $previewSession } from './preview';

/**
 * The frame around every preview style. It owns the connection, so
 * switching styles keeps it, and covers every state without a document.
 * Styles only render once there is one.
 */
export const PreviewLayout: Component<ParentProps> = (props) => {
  const preview = useValue($preview);
  useClientValue($previewSession);

  const live = () => {
    const current = preview();
    return current.status === 'live' ? current : undefined;
  };

  const failure = () => {
    const current = preview();
    return current.status === 'failed' ? current.failure : undefined;
  };

  return (
    <Frame>
      <MarkdownHeader title={live()?.document.name ?? 'Preview'}>
        <Show when={live()?.connected === false}>
          <Text
            as="span"
            role="status"
            size={2}
            color="lowContrast"
            selectable={false}
          >
            Reconnecting…
          </Text>
        </Show>
      </MarkdownHeader>

      <FrameBody as="article">
        <Switch fallback={<DocumentSkeleton />}>
          <Match when={live()}>{props.children}</Match>
          <Match when={failure()}>
            {(reason) => <PreviewNotice reason={reason()} />}
          </Match>
          <Match when={preview().status === 'ended'}>
            <PreviewNotice reason="ended" />
          </Match>
        </Switch>
      </FrameBody>
    </Frame>
  );
};
