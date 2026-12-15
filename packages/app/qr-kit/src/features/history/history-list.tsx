import { For, type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects-next/solid';
import {
  Badge,
  Card,
  ContextMenu,
  ContextMenuItem,
  Flex,
  Grid,
  Text,
} from '@lib/ui';
import type { HistoryOrigin } from './history-db';
import { KIND_LABELS, summaryFor } from '../viewer/details';
import { resultHref } from '../viewer/address';
import { $entryMenu, $entryMenuToggled, type HistoryItem } from './history';
import * as css from './history-list.css';

const timeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

interface HistoryListProps {
  /** The codes to list, in the order given. */
  entries: readonly HistoryItem[];

  /** Remove one code from the history. */
  onDelete: (id: number) => void;
}

/** How each origin reads next to an entry's time. */
const ORIGIN_LABELS: Record<HistoryOrigin, string> = {
  scanned: 'Scanned',
  generated: 'Generated',
};

/**
 * Past codes, one per row: a badge for the kind of code, one line that
 * names it, and whether it was scanned or generated, and when. The line says what the code was,
 * not what it spelled: a Wi-Fi code shows its network's name, a contact
 * its name. The details, a password included, wait on the result page.
 *
 * Each entry is one card linking to that page, so a scanned address
 * can't be mistaken for a link to the address. A right click or long
 * press opens the entry's menu. A code's contents are someone else's words and only
 * ever render as text.
 */
export const HistoryList: Component<HistoryListProps> = (props) => {
  const openMenu = useValue($entryMenu);
  const toggleMenu = useAction($entryMenuToggled);

  return (
    <Flex
      as="ol"
      direction="column"
      gap={1}
      class={css.list}
      testId="history-list"
    >
      <For each={props.entries}>
        {(entry) => (
          <Flex as="li" direction="column">
            <ContextMenu
              testId="history-entry-menu"
              display="block"
              areaClass={css.area}
              open={openMenu() === entry.id}
              onOpenChange={(open) => void toggleMenu(entry.id, open)}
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
              <Card
                as="a"
                href={resultHref(entry, 'history')}
                variant="ghost"
                class={css.entry}
                testId="history-entry"
              >
                <Grid
                  as="div"
                  align="center"
                  gapX={3}
                  gapY={1}
                  class={css.columns}
                >
                  <Badge color="neutral">
                    {KIND_LABELS[entry.payload.kind]}
                  </Badge>

                  <Text as="span" size={3} truncate selectable={false}>
                    {summaryFor(entry)}
                  </Text>

                  <Text
                    as="span"
                    size={2}
                    color="lowContrast"
                    selectable={false}
                    class={css.time}
                  >
                    {ORIGIN_LABELS[entry.origin]}{' '}
                    {timeFormat.format(entry.createdAt)}
                  </Text>
                </Grid>
              </Card>
            </ContextMenu>
          </Flex>
        )}
      </For>
    </Flex>
  );
};
