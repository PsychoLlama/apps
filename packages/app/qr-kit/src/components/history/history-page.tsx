import { Show, type Component } from 'solid-js';
import { useAction, useClientValue } from '@lib/effects/solid';
import { Frame, FrameBody } from '@lib/shell';
import { Flex, Heading, Text } from '@lib/ui';
import { $deleteScan, $history } from '../../effects';
import { ClearHistory } from './clear-history';
import { HistoryList } from './history-list';
import { ReaderHeader } from '../layout/reader-header';

/**
 * The scan history page: every code scanned on this device, newest
 * first, with a way to erase one or all of them. The list uses the
 * page's full width.
 */
export const HistoryPage: Component = () => {
  // IndexedDB can't be read during pre-render, so the list arrives once
  // the client mounts. Nothing shows until then: an empty-state message
  // would flash at everyone who does have history.
  const history = useClientValue($history);
  const deleteScan = useAction($deleteScan);

  return (
    <Frame>
      <ReaderHeader trail={[{ label: 'History' }]} />

      <FrameBody>
        <Flex as="div" direction="column" gap={4}>
          <Flex as="header" align="center" justify="between" gap={3}>
            <Heading as="h1" size={6} weight="medium" selectable={false}>
              History
            </Heading>

            <Show when={history()?.length}>
              <ClearHistory />
            </Show>
          </Flex>

          <Show when={history()}>
            {(entries) => (
              <Show
                when={entries().length > 0}
                fallback={
                  <Text
                    as="p"
                    size={3}
                    color="lowContrast"
                    selectable={false}
                    testId="history-empty"
                  >
                    Codes you scan are saved here, on this device.
                  </Text>
                }
              >
                <HistoryList entries={entries()} onDelete={deleteScan} />
              </Show>
            )}
          </Show>
        </Flex>
      </FrameBody>
    </Frame>
  );
};
