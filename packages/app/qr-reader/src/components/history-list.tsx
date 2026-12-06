import { For, type Component } from 'solid-js';
import { Flex, Text } from '@lib/ui';
import type { HistoryEntry } from '../platform/history-db';

const timeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

interface HistoryListProps {
  /** The scans to list, in the order given. */
  entries: readonly HistoryEntry[];
}

/**
 * Past scans, one per row: what the code said and when it was scanned.
 * A code's contents are someone else's words and only ever render as text.
 */
export const HistoryList: Component<HistoryListProps> = (props) => (
  <Flex as="ol" direction="column" gap={4} testId="history-list">
    <For each={props.entries}>
      {(entry) => (
        <Flex as="li" direction="column" gap={1}>
          <Text as="span" size={3} truncate selectable>
            {entry.text}
          </Text>
          <Text as="span" size={2} color="lowContrast" selectable={false}>
            {timeFormat.format(entry.scannedAt)}
          </Text>
        </Flex>
      )}
    </For>
  </Flex>
);
