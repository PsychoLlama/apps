import { For, Show, createMemo, onSettled } from 'solid-js';
import type { Component } from 'solid-js';
import { Flex, IconButton, ScrollArea, Text, TextField } from '@lib/ui';
import IconBack from 'virtual:icons/mdi/arrow-left';
import IconClose from 'virtual:icons/mdi/close';
import IconSearch from 'virtual:icons/mdi/magnify';
import type { IconPackSummary } from '../catalog/icons';
import { PackCard } from '../catalog/pack-card';
import * as css from './icon-grid.css';

interface PackListViewProps {
  packs: ReadonlyArray<IconPackSummary> | undefined;
  activePackId: string;
  search: string;
  onSearch: (value: string) => void;
  onPick: (id: string) => void;

  /** Leave the picker and return to the properties inspector. */
  onClose: () => void;
}

/** Every pack in the catalog, searchable, each shown as a card to pick. */
export const PackListView: Component<PackListViewProps> = (props) => {
  const filtered = createMemo<ReadonlyArray<IconPackSummary>>(() => {
    const list = props.packs;
    if (!list) return [];
    const term = props.search.trim().toLowerCase();
    if (!term) return list;
    return list.filter(
      (pack) =>
        pack.name.toLowerCase().includes(term) ||
        pack.id.toLowerCase().includes(term),
    );
  });

  // Captured on render via the active card's `ref`; consumed in
  // `onSettled` to land focus on the user's last-picked pack when the
  // view is re-entered. `block: 'nearest'` keeps the page (and the
  // ScrollArea) from jumping when the active card is already visible.
  let activeButtonRef: HTMLButtonElement | undefined;
  onSettled(() => {
    if (!activeButtonRef) return;
    activeButtonRef.scrollIntoView({ block: 'nearest' });
    activeButtonRef.focus({ preventScroll: true });
  });

  return (
    <>
      <Flex as="div" align="center" gap={2}>
        <IconButton
          testId="icon-grid-pack-list-close"
          size={1}
          variant="ghost"
          color="neutral"
          aria-label="Back to editor"
          onClick={props.onClose}
        >
          <IconBack aria-hidden="true" />
        </IconButton>
        <Flex as="div" grow>
          <Text as="span" size={2} weight="medium" truncate selectable={false}>
            Icon packs
          </Text>
        </Flex>
      </Flex>

      <TextField
        testId="icon-grid-pack-search"
        type="search"
        placeholder="Search packs…"
        autocomplete="off"
        autocapitalize="none"
        enterkeyhint="search"
        value={props.search}
        onInput={(event) => props.onSearch(event.currentTarget.value)}
        aria-label="Search icon packs"
        left={<IconSearch aria-hidden="true" />}
        right={
          <Show when={props.search.length > 0}>
            <IconButton
              testId="icon-grid-pack-search-clear"
              size={1}
              variant="ghost"
              color="neutral"
              aria-label="Clear pack search"
              onClick={() => props.onSearch('')}
            >
              <IconClose aria-hidden="true" />
            </IconButton>
          </Show>
        }
      />

      <Show
        when={props.packs && props.packs.length > 0}
        fallback={
          <Flex as="div" justify="center" class={css.empty}>
            <Text as="span" size={2} color="lowContrast" selectable={false}>
              Loading packs…
            </Text>
          </Flex>
        }
      >
        <Show
          when={filtered().length > 0}
          fallback={
            <Flex as="div" justify="center" class={css.empty}>
              <Text as="span" size={2} color="lowContrast" selectable={false}>
                No packs match “{props.search}”
              </Text>
            </Flex>
          }
        >
          <ScrollArea type="hover" scrollbars="vertical" class={css.scroller}>
            <Flex as="div" direction="column" gap={3} class={css.packList}>
              <For each={filtered()}>
                {(pack) => {
                  const isActive = () => pack.id === props.activePackId;
                  return (
                    <PackCard
                      pack={pack}
                      active={isActive()}
                      ref={(el) => {
                        if (isActive()) activeButtonRef = el;
                      }}
                      onClick={() => props.onPick(pack.id)}
                    />
                  );
                }}
              </For>
            </Flex>
          </ScrollArea>
        </Show>
      </Show>
    </>
  );
};
