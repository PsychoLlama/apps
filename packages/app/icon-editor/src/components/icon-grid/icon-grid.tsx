import { Match, Switch, createEffect, createMemo } from 'solid-js';
import type { Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { Flex } from '@lib/ui';
import {
  toIconRef,
  type IconEntry,
  type IconPackManifest,
  type IconRef,
} from '../../icons';
import { $loadMissingPackData } from '../../effects';
import {
  $packCache,
  $packSearchChanged,
  $pageChanged,
  $picker,
  $pickerViewChanged,
  $searchChanged,
  activePackOf,
  entryKey,
  missingPackDataOf,
  pageViewOf,
} from '../../state';
import { PackDetailView } from './pack-detail-view';
import { PackInfoView } from './pack-info-view';
import { PackListView } from './pack-list-view';
import * as css from './icon-grid.css';

interface IconGridProps {
  /**
   * Currently selected icon — highlights the matching tile. `undefined`
   * before the user has picked anything; the picker still opens to the
   * default pack so browsing works without a selection.
   */
  selected: IconRef | undefined;

  /** Called when the user picks a different icon. */
  onSelect: (icon: IconRef) => void;

  /**
   * Called when the user picks a pack from the list. The editor swaps
   * the active pack (clearing the selected icon if it belonged to a
   * different one) and returns to the properties inspector.
   */
  onSelectPack: (packId: string) => void;

  /** Leave the picker and return to the properties inspector. */
  onClose: () => void;
}

/**
 * Searchable icon picker with two views: a pack list (browse all
 * iconify collections, see preview tiles) and a pack detail
 * (search-and-pick within one pack). Manifests + page chunks are
 * fetched lazily — the grid only loads bodies for icons currently
 * matching the search.
 */
export const IconGrid: Component<IconGridProps> = (props) => {
  const picker = useValue($picker);
  const packCache = useValue($packCache);
  const [changeView] = useAction($pickerViewChanged);
  const [changeSearch] = useAction($searchChanged);
  const [changePackSearch] = useAction($packSearchChanged);
  const [changePage] = useAction($pageChanged);
  const [loadMissing] = useAction($loadMissingPackData);

  // The editor fetches the pack catalog and lands every icon write in
  // the active pack, so both are already arranged by the time the grid
  // mounts.

  const pack = () => activePackOf(picker());

  /**
   * The current slice. One memo over the whole derivation so a search
   * keystroke walks the (proxied) name array once, not once per field
   * the render reads.
   */
  const view = createMemo(() => pageViewOf(picker()));

  /**
   * The entry cache, re-read when a chunk lands. `equals: false` because
   * the `Map` reference is stable across arrivals — the version counter
   * is what actually changed. Tiles walk the `Map` directly, with no
   * tracking node per `pack:name` key.
   */
  const entries = createMemo(
    () => {
      void picker().entriesVersion;
      return packCache().entries;
    },
    { equals: false },
  );

  // The picker's only fetch trigger: whatever the current view needs
  // and state doesn't hold. Every path that moves the pack, the filter,
  // or the page converges here, so none of them has to remember to
  // start its own request.
  const missing = createMemo(() => missingPackDataOf(picker(), view()));
  createEffect(missing, (next) => {
    loadMissing(next);
  });

  const getEntry = (packId: string, name: string): IconEntry | undefined =>
    entries().get(entryKey(packId, name));

  const handlePickIcon = (manifest: IconPackManifest, name: string) => {
    const entry = getEntry(manifest.id, name);
    if (!entry) return;
    const summary = pack();
    props.onSelect(
      toIconRef(
        {
          id: manifest.id,
          width: manifest.width,
          height: manifest.height,
          license: summary?.license,
          author: summary?.author,
        },
        entry,
      ),
    );
  };

  return (
    <Flex as="div" direction="column" gap={3} class={css.root}>
      <Switch>
        <Match when={picker().view === 'packs'}>
          <PackListView
            packs={picker().packs}
            activePackId={picker().activePackId}
            search={picker().packSearch}
            onSearch={changePackSearch}
            onPick={props.onSelectPack}
            onClose={props.onClose}
          />
        </Match>
        <Match when={picker().view === 'pack-detail'}>
          <PackDetailView
            pack={pack()}
            manifest={view().manifest}
            getEntry={getEntry}
            search={picker().search}
            onSearch={changeSearch}
            visible={view().names}
            pageStart={view().start}
            total={view().total}
            currentPage={view().page}
            pageCount={view().pageCount}
            onPageChange={changePage}
            selected={props.selected}
            onPickIcon={handlePickIcon}
            onClose={props.onClose}
            onShowInfo={() => changeView('pack-info')}
          />
        </Match>
        <Match when={picker().view === 'pack-info'}>
          <PackInfoView
            pack={pack()}
            onShowIcons={() => changeView('pack-detail')}
          />
        </Match>
      </Switch>
    </Flex>
  );
};
