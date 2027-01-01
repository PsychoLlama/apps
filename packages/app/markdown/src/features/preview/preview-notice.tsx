import { Show, type Component } from 'solid-js';
import { Button, Flex, Heading, Text } from '@lib/ui';
import type { PreviewFailure } from './preview';

interface Notice {
  title: string;
  body: string;

  /** Whether reloading might help. */
  retry: boolean;
}

const NOTICES: Record<PreviewFailure | 'ended', Notice> = {
  'no-address': {
    title: 'Nothing to preview',
    body: 'Open a preview from your editor.',
    retry: false,
  },
  unreachable: {
    title: "Can't reach your editor",
    body: 'Check that the preview is still running. This page keeps trying.',
    retry: false,
  },
  blocked: {
    title: 'Access is blocked',
    body: "Your editor serves the document from this device. Allow access to local apps in your browser's site settings, then try again.",
    retry: true,
  },
  refused: {
    title: 'Connection refused',
    body: 'The link may have expired. Open a new preview from your editor.',
    retry: true,
  },
  malformed: {
    title: "Can't read this preview",
    body: "Your editor sent something this page doesn't understand. Its plugin may need an update.",
    retry: true,
  },
  ended: {
    title: 'Preview ended',
    body: 'You can close this tab.',
    retry: false,
  },
};

interface PreviewNoticeProps {
  /** Why there's no document on the page. */
  reason: PreviewFailure | 'ended';
}

/** Stands in for the document when there isn't one. */
export const PreviewNotice: Component<PreviewNoticeProps> = (props) => {
  const notice = () => NOTICES[props.reason];

  return (
    <Flex as="section" role="status" direction="column" align="start" gap={4}>
      <Flex as="header" direction="column" gap={2}>
        <Heading as="h1" size={6} weight="medium" selectable={false}>
          {notice().title}
        </Heading>
        <Text as="p" size={3} color="lowContrast" selectable={false}>
          {notice().body}
        </Text>
      </Flex>

      <Show when={notice().retry}>
        <Button
          testId="retry-preview"
          variant="soft"
          color="neutral"
          onClick={() => window.location.reload()}
        >
          Try again
        </Button>
      </Show>
    </Flex>
  );
};
