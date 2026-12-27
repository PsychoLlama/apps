/** Unit tests for what choosing a pack does to the picker. */

import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import type {
  IconEntry,
  IconPackManifest,
  IconPageResult,
} from '../../catalog/icons';
import {
  $manifestLoaded,
  $packCache,
  $pageChanged,
  $pageIngested,
  $picker,
  $searchChanged,
  entryKey,
} from '../../picker/picker';
import { $packChosen } from '../editor';

const entry = (name: string, body = '<path/>'): IconEntry => ({ name, body });

const manifest = (
  id: string,
  names: string[],
  overrides: Partial<IconPackManifest> = {},
): IconPackManifest => ({
  id,
  name: id,
  width: 24,
  height: 24,
  total: names.length,
  names,
  pages: [`/${id}/page-0.json`],
  pageStart: [0],
  ...overrides,
});

const pageResult = (packId: string, entries: IconEntry[]): IconPageResult => ({
  packId,
  pageUrl: `/${packId}/page-0.json`,
  entries,
});

describe('$packChosen', () => {
  it('switches the active pack and resets filter/page state, landing on the detail view', async () => {
    await using effects = createTestController();
    const picker = effects.use($picker);
    const searchChanged = effects.use($searchChanged);
    const pageChanged = effects.use($pageChanged);
    const packChosen = effects.use($packChosen);

    searchChanged('home');
    pageChanged(3);
    packChosen('tabler');

    flush();
    expect(picker).toMatchObject({
      activePackId: 'tabler',
      search: '',
      currentPage: 0,
      view: 'pack-detail',
    });
  });

  it('drops manifests and bodies that no longer belong to the active pack', async () => {
    await using effects = createTestController();
    const picker = effects.use($picker);
    const cache = effects.use($packCache);
    const manifestLoaded = effects.use($manifestLoaded);
    const pageIngested = effects.use($pageIngested);
    const packChosen = effects.use($packChosen);

    manifestLoaded(manifest('mdi', ['home']));
    manifestLoaded(manifest('tabler', ['rocket']));
    pageIngested(pageResult('mdi', [entry('home')]));
    pageIngested(pageResult('tabler', [entry('rocket')]));
    packChosen('tabler');

    flush();
    expect(Object.keys(picker.manifests)).toEqual(['tabler']);
    expect([...cache().entries.keys()]).toEqual([entryKey('tabler', 'rocket')]);
  });

  it('drops the requests alongside the data, so a revisited pack refetches instead of looking permanently fulfilled', async () => {
    await using effects = createTestController();
    const cache = effects.use($packCache);
    const packChosen = effects.use($packChosen);

    cache().manifestRequests.set('mdi', Promise.resolve(manifest('mdi', [])));
    cache().pageRequests.set('mdi', new Map());
    packChosen('tabler');

    flush();
    expect(cache().manifestRequests.size).toBe(0);
    expect(cache().pageRequests.size).toBe(0);
  });
});
