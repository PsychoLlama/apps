import { Show, type Component } from 'solid-js';
import { useClientValue } from '@lib/effects/solid';
import { Frame, FrameBody } from '@lib/shell';
import { Container, Flex, Heading, Text } from '@lib/ui';
import { $history } from '../../effects';
import { ClearHistory } from './clear-history';
import { HistoryList } from './history-list';
import { ReaderHeader } from '../layout/reader-header';

/**
 * The scan history page: every code scanned on this device, newest
 * first, with a way to erase them.
 */
export const HistoryPage: Component = () => {
  // IndexedDB can't be read during pre-render, so the list arrives once
  // the client mounts. Nothing shows until then: an empty-state message
  // would flash at everyone who does have history.
  const history = useClientValue($history);

  return (
    <Frame>
      <ReaderHeader trail={[{ label: 'History' }]} />

      <FrameBody>
        <Container as="div" size={2}>
          <Flex as="div" direction="column" gap={5}>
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
                  <HistoryList entries={entries()} />
                </Show>
              )}
            </Show>
          </Flex>
        </Container>
      </FrameBody>
    </Frame>
  );
};
