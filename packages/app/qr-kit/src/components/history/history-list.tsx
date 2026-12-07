import { For, type Component } from 'solid-js';
import { A } from '@solidjs/router';
import { useAction, useValue } from '@lib/effects/solid';
import { ContextMenu, ContextMenuItem, Flex, Text } from '@lib/ui';
import type { HistoryItem } from '../../effects';
import { KIND_LABELS, summaryFor } from '../../scan-details';
import { resultHref } from '../../scan-url';
import { $entryMenu, $entryMenuToggled } from '../../state';
import * as css from './history-list.css';

const timeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

interface HistoryListProps {
  /** The scans to list, in the order given. */
  entries: readonly HistoryItem[];

  /** Remove one scan from the history. */
  onDelete: (id: number) => void;
}

/**
 * Past scans, one per row. A row says what the code was, not what it
 * spelled: a Wi-Fi code shows its network's name, a contact its name.
 * The details, a password included, wait on the result page.
 *
 * The whole row is one link to that page, so a scanned address can't be
 * mistaken for a link to the address. A right click or long press opens
 * the row's menu. A code's contents are someone else's words and only
 * ever render as text.
 */
export const HistoryList: Component<HistoryListProps> = (props) => {
  const openMenu = useValue($entryMenu);
  const toggleMenu = useAction($entryMenuToggled);

  return (
    <Flex as="ol" direction="column" class={css.list} testId="history-list">
      <For each={props.entries}>
        {(entry) => (
          <Flex as="li" direction="column" class={css.row}>
            <ContextMenu
              testId="history-entry-menu"
              display="block"
              areaClass={css.area}
              open={openMenu() === entry.id}
              onOpenChange={(open) => toggleMenu(entry.id, open)}
              content={
                <ContextMenuItem
                  testId="history-entry-delete"
                  color="danger"
                  onSelect={() => props.onDelete(entry.id)}
                >
                  Delete
                </ContextMenuItem>
              }
            >
              <A
                href={resultHref(entry)}
                class={css.entry}
                data-testid="history-entry"
              >
                <Text as="span" size={3} truncate selectable={false}>
                  {summaryFor(entry)}
                </Text>

                <Flex as="div" gap={3} class={css.meta}>
                  <Text
                    as="span"
                    size={2}
                    color="lowContrast"
                    selectable={false}
                  >
                    {KIND_LABELS[entry.payload.kind]}
                  </Text>
                  <Text
                    as="span"
                    size={2}
                    color="lowContrast"
                    selectable={false}
                  >
                    {timeFormat.format(entry.scannedAt)}
                  </Text>
                </Flex>
              </A>
            </ContextMenu>
          </Flex>
        )}
      </For>
    </Flex>
  );
};
