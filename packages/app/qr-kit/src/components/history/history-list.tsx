import { For, type Component } from 'solid-js';
import { A } from '@solidjs/router';
import { Flex, IconButton, Text, Tooltip } from '@lib/ui';
import IconDelete from 'virtual:icons/mdi/delete-outline';
import type { HistoryEntry } from '../../platform/history-db';
import { resultHref } from '../../scan-url';
import * as css from './history-list.css';

const timeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

interface HistoryListProps {
  /** The scans to list, in the order given. */
  entries: readonly HistoryEntry[];

  /** Remove one scan from the history. */
  onDelete: (id: number) => void;
}

/**
 * Past scans, one per row. The whole entry, contents and time, is one
 * link to the scan's result page, so a scanned address can't be mistaken
 * for a link to that address. A code's contents are someone else's words
 * and only ever render as text.
 */
export const HistoryList: Component<HistoryListProps> = (props) => (
  <Flex as="ol" direction="column" class={css.list} testId="history-list">
    <For each={props.entries}>
      {(entry) => (
        <Flex as="li" align="center" gap={2} class={css.row}>
          <A
            href={resultHref(entry)}
            class={css.entry}
            data-testid="history-entry"
          >
            <Text as="span" size={3} truncate selectable={false}>
              {entry.text}
            </Text>
            <Text
              as="span"
              size={2}
              color="lowContrast"
              selectable={false}
              class={css.time}
            >
              {timeFormat.format(entry.scannedAt)}
            </Text>
          </A>

          <Tooltip
            display="block"
            content="Delete"
            side="left"
            hoverable={false}
            testId="history-delete-tooltip"
          >
            {({ 'aria-describedby': labelId, ...trigger }) => (
              <IconButton
                {...trigger}
                // The tooltip is the name, so it labels rather than describes.
                aria-labelledby={labelId}
                testId="history-delete"
                variant="ghost"
                color="neutral"
                onClick={() => props.onDelete(entry.id)}
              >
                <IconDelete width="20" height="20" aria-hidden="true" />
              </IconButton>
            )}
          </Tooltip>
        </Flex>
      )}
    </For>
  </Flex>
);
