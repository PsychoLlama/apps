import { Show } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { Button, Flex, Heading, LinkButton, Text } from '@lib/ui';
import IconDelete from 'virtual:icons/mdi/delete-outline';
import IconDownload from 'virtual:icons/mdi/download-outline';
import { $deleted, $deleteLogs } from './log-storage';
import { $serviceWorkerActive } from './service-worker';

const logStorageHeadingId = 'settings-log-storage-heading';

/**
 * The Log storage group: export or delete the logs persisted on this
 * device. Uses an `h3`, since it sits under an "Advanced" heading.
 */
export const LogStorageSettings = () => {
  const deleted = useValue($deleted);
  const [deleteLogs] = useAction($deleteLogs);
  const serviceWorkerActive = useValue($serviceWorkerActive);

  return (
    <Flex as="section" direction="column" gap={3}>
      <Flex as="header" direction="column" gap={2}>
        <Heading
          as="h3"
          id={logStorageHeadingId}
          size={4}
          weight="medium"
          selectable={false}
        >
          Log storage
        </Heading>
        <Text as="p" size={2} color="lowContrast" selectable={false}>
          Debug logs are saved locally. They are never uploaded or shared.
        </Text>
      </Flex>

      <Flex as="div" direction="row" align="center" gap={3} wrap="wrap">
        {/* The service worker serves the export, so there's nothing to
            link to until it's active. Anchors can't be disabled, so a
            disabled button stands in. */}
        <Show
          when={serviceWorkerActive()}
          fallback={
            <Button
              as="button"
              testId="devtools-log-export"
              variant="soft"
              color="neutral"
              disabled
            >
              <IconDownload aria-hidden="true" />
              Export
            </Button>
          }
        >
          {/* `target="_self"` rather than `download`: a `download` anchor
              skips the service worker that serves the export. */}
          <LinkButton
            testId="devtools-log-export"
            variant="soft"
            color="neutral"
            href="/api/local/logs"
            target="_self"
          >
            <IconDownload aria-hidden="true" />
            Export
          </LinkButton>
        </Show>
        <Button
          as="button"
          testId="devtools-log-delete"
          variant="soft"
          color="neutral"
          onClick={deleteLogs}
        >
          <IconDelete aria-hidden="true" />
          Delete all
        </Button>

        {/* Always mounted: a live region only announces what changes
            inside it. */}
        <Text
          as="span"
          role="status"
          testId="devtools-log-deleted"
          size={2}
          color="lowContrast"
          selectable={false}
        >
          {deleted() ? 'Logs deleted' : ''}
        </Text>
      </Flex>
    </Flex>
  );
};
