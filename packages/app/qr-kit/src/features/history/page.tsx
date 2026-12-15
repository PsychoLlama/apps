import { Show, type Component } from 'solid-js';
import { useAction, useClientValue } from '@lib/effects-next/solid';
import { Frame, FrameBody } from '@lib/shell';
import { Flex, Heading, Text } from '@lib/ui';
import { $deleteCode, $history } from './history';
import { ClearHistory } from './clear-history';
import { HistoryList } from './history-list';
import { ReaderHeader } from '../../layout/reader-header';

/**
 * The history page: every code scanned or generated on this device,
 * newest first, with a way to erase one or all of them. The list uses the
 * page's full width.
 */
export const HistoryPage: Component = () => {
  // IndexedDB can't be read during pre-render, so the list arrives once
  // the client mounts. Nothing shows until then: an empty-state message
  // would flash at everyone who does have history.
  const history = useClientValue($history);
  const deleteCode = useAction($deleteCode);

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
                    Codes you scan or generate are saved here, on this device.
                  </Text>
                }
              >
                <HistoryList
                  entries={entries()}
                  onDelete={(id) => void deleteCode(id)}
                />
              </Show>
            )}
          </Show>
        </Flex>
      </FrameBody>
    </Frame>
  );
};
