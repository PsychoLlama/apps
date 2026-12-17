/* eslint-disable solid/no-innerhtml -- icon bodies come from bundled
 * iconify packs, sliced and emitted as static assets at build time. No
 * untrusted input ever reaches innerHTML. */

import { For, Show } from 'solid-js';
import type { Component } from 'solid-js';
import { Flex, IconButton, ScrollArea, Text, TextField } from '@lib/ui';
import IconBack from 'virtual:icons/mdi/arrow-left';
import IconClose from 'virtual:icons/mdi/close';
import IconInfo from 'virtual:icons/mdi/information-outline';
import IconNext from 'virtual:icons/mdi/chevron-right';
import IconPrev from 'virtual:icons/mdi/chevron-left';
import IconSearch from 'virtual:icons/mdi/magnify';
import {
  toIconRef,
  type IconEntry,
  type IconPackManifest,
  type IconPackSummary,
  type IconRef,
} from '../catalog/icons';
import * as css from './icon-grid.css';

const numberFormat = new Intl.NumberFormat();

interface PackDetailViewProps {
  pack: IconPackSummary | undefined;
  manifest: IconPackManifest | undefined;

  /**
   * Pull the resolved entry for `(pack, name)`. Subscribes to the
   * entries version signal so tiles re-render once when a fetched
   * chunk lands, without paying per-key proxy lookups.
   */
  getEntry: (pack: string, name: string) => IconEntry | undefined;
  search: string;
  onSearch: (value: string) => void;
  visible: ReadonlyArray<string>;

  /** First-icon index (0-based) of the current page within the filtered list. */
  pageStart: number;
  total: number;
  currentPage: number;
  pageCount: number;
  onPageChange: (page: number) => void;

  /** `undefined` until the user picks an icon — no tile reads as selected. */
  selected: IconRef | undefined;
  onPickIcon: (manifest: IconPackManifest, name: string) => void;

  /** Leave the picker and return to the properties inspector. */
  onClose: () => void;

  /** Switch to the in-place pack info view (DataList of metadata). */
  onShowInfo: () => void;
}

/** One pack's icons, searchable and paged, each a tile to pick. */
export const PackDetailView: Component<PackDetailViewProps> = (props) => {
  const goPrev = () => props.onPageChange(Math.max(0, props.currentPage - 1));
  const goNext = () =>
    props.onPageChange(Math.min(props.pageCount - 1, props.currentPage + 1));
  const formatRange = () => {
    const start = props.pageStart + 1;
    const end = start + props.visible.length - 1;
    return `${numberFormat.format(start)}–${numberFormat.format(end)} of ${numberFormat.format(props.total)}`;
  };

  return (
    <>
      <Flex as="div" align="center" gap={2}>
        <IconButton
          testId="icon-grid-pack-detail-close"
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
            {props.pack?.name ?? 'Loading…'}
          </Text>
        </Flex>
        <IconButton
          testId="icon-grid-pack-info"
          size={1}
          variant="ghost"
          color="neutral"
          aria-label="Pack information"
          onClick={props.onShowInfo}
        >
          <IconInfo aria-hidden="true" />
        </IconButton>
      </Flex>

      <TextField
        testId="icon-grid-search"
        type="search"
        placeholder="Search icons…"
        autocomplete="off"
        autocapitalize="none"
        enterkeyhint="search"
        value={props.search}
        onInput={(event) => props.onSearch(event.currentTarget.value)}
        aria-label="Search icons"
        left={<IconSearch aria-hidden="true" />}
        right={
          <Show when={props.search.length > 0}>
            <IconButton
              testId="icon-grid-search-clear"
              size={1}
              variant="ghost"
              color="neutral"
              aria-label="Clear search"
              onClick={() => props.onSearch('')}
            >
              <IconClose aria-hidden="true" />
            </IconButton>
          </Show>
        }
      />

      <Show
        when={props.manifest}
        fallback={
          <Flex as="div" justify="center" class={css.empty}>
            <Text as="span" size={2} color="lowContrast" selectable={false}>
              Loading {props.pack?.name ?? 'pack'}…
            </Text>
          </Flex>
        }
      >
        {(manifest) => (
          <Show
            when={props.total > 0}
            fallback={
              <Flex as="div" justify="center" class={css.empty}>
                <Text as="span" size={2} color="lowContrast" selectable={false}>
                  No icons match “{props.search}”
                </Text>
              </Flex>
            }
          >
            <ScrollArea type="hover" scrollbars="vertical" class={css.scroller}>
              {/* CSS Grid with auto-fill columns has no @lib/ui equivalent. */}
              {/* eslint-disable-next-line custom/require-ui-primitives */}
              <div class={css.grid}>
                <For each={props.visible}>
                  {(name) => {
                    const entry = () => props.getEntry(manifest().id, name);
                    const isSelected = () =>
                      props.selected?.pack === manifest().id &&
                      props.selected.name === name;
                    return (
                      // The tile is a custom-styled click target with no
                      // @lib/ui analogue (Button enforces solid/soft/etc).
                      // eslint-disable-next-line custom/require-ui-primitives
                      <button
                        type="button"
                        class={[css.tile, { [css.tileActive]: isSelected() }]}
                        title={name}
                        aria-label={name}
                        aria-pressed={isSelected() ? 'true' : 'false'}
                        disabled={!entry()}
                        onClick={() => props.onPickIcon(manifest(), name)}
                      >
                        <Show
                          when={entry()}
                          fallback={
                            // Skeleton block while the body fetches.
                            // eslint-disable-next-line custom/require-ui-primitives
                            <span class={css.tileSkeleton} aria-hidden="true" />
                          }
                        >
                          {(loaded) => {
                            const ref = () => toIconRef(manifest(), loaded());
                            return (
                              <svg
                                class={css.tileIcon}
                                viewBox={`0 0 ${ref().width} ${ref().height}`}
                                innerHTML={ref().body}
                              />
                            );
                          }}
                        </Show>
                      </button>
                    );
                  }}
                </For>
              </div>
            </ScrollArea>
            <Flex
              as="nav"
              align="center"
              justify="between"
              gap={2}
              aria-label="Pagination"
              class={css.pager}
            >
              <IconButton
                testId="icon-grid-prev-page"
                size={1}
                variant="ghost"
                color="neutral"
                aria-label="Previous page"
                disabled={props.currentPage === 0}
                onClick={goPrev}
              >
                <IconPrev aria-hidden="true" />
              </IconButton>
              <Text as="span" size={1} color="lowContrast" selectable={false}>
                {formatRange()}
              </Text>
              <IconButton
                testId="icon-grid-next-page"
                size={1}
                variant="ghost"
                color="neutral"
                aria-label="Next page"
                disabled={props.currentPage >= props.pageCount - 1}
                onClick={goNext}
              >
                <IconNext aria-hidden="true" />
              </IconButton>
            </Flex>
          </Show>
        )}
      </Show>
    </>
  );
};
