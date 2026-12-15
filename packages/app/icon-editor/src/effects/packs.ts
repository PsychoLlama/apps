/// <reference types="@dev/vite-plugin-icon-packs/types" />

import { assert } from '@lib/assert';
import { gather, seq, task, type ValueOf } from '@lib/effects-next';
import indexUrl from 'virtual:icon-packs';
import type {
  IconEntry,
  IconIndexPayload,
  IconPackManifest,
  IconPackSummary,
  IconPageRequest,
} from '../icons';
import {
  $manifestLoaded,
  $packAssetsRequested,
  $packsLoaded,
  $pageIngested,
  $picker,
  type MissingPackData,
} from '../state';

const fetchJson = async <T>(url: string): Promise<T> => {
  const response = await fetch(url);

  // Every asset is emitted by the build, so a miss is a bug.
  assert(response.ok, `Failed to fetch ${url}: ${response.status}`);

  return (await response.json()) as T;
};

/**
 * The pack catalog, landed in `$picker`. Fetched once for as long as
 * anything holds it, so every lookup that needs it shares one request.
 */
export const $packIndex = seq([
  $packsLoaded,
  task(async (packsLoaded: ValueOf<typeof $packsLoaded>) => {
    const { packs } = await fetchJson<IconIndexPayload>(indexUrl);
    packsLoaded(packs);

    return packs;
  }),
]);

const manifestInputs = gather([$picker, $packAssetsRequested, $manifestLoaded]);

/**
 * Load a pack's manifest — names plus chunk URLs — into `$picker`,
 * fetching only on a miss.
 */
export const $loadManifest = seq([
  manifestInputs,
  task(
    ([picker, packAssetsRequested, manifestLoaded]: ValueOf<
      typeof manifestInputs
    >) =>
      async (pack: IconPackSummary): Promise<IconPackManifest> => {
        const cached = picker.manifests[pack.id];
        if (cached) return cached;

        packAssetsRequested(pack.id, [pack.manifestUrl]);
        const manifest = await fetchJson<IconPackManifest>(pack.manifestUrl);
        manifestLoaded(manifest);

        return manifest;
      },
  ),
]);

const pageInputs = gather([$picker, $packAssetsRequested, $pageIngested]);

/**
 * Load one body chunk into `$iconEntries`, skipped if it has already been
 * asked for. Callers that want a specific icon read it back from there.
 */
export const $loadPage = seq([
  pageInputs,
  task(
    ([picker, packAssetsRequested, pageIngested]: ValueOf<
      typeof pageInputs
    >) => {
      // Chunks asked for since the store was last read. A write lands at
      // the next flush, so the ledger there is one step behind a second
      // caller in the same tick.
      const asking = new Set<string>();

      return async (request: IconPageRequest): Promise<void> => {
        if (picker.requested[request.packId]?.includes(request.pageUrl)) return;
        if (asking.has(request.pageUrl)) return;

        asking.add(request.pageUrl);
        packAssetsRequested(request.packId, [request.pageUrl]);
        const entries = await fetchJson<IconEntry[]>(request.pageUrl);
        pageIngested({ ...request, entries });
      };
    },
  ),
]);

const missingInputs = gather([$loadManifest, $loadPage]);

/**
 * Fill in whatever the picker's view is missing: the active pack's
 * manifest first, then the body chunks its visible tiles need. Chunks
 * load side by side, each landing as it arrives.
 */
export const $loadMissingPackData = seq([
  missingInputs,
  task(
    ([loadManifest, loadPage]: ValueOf<typeof missingInputs>) =>
      async (missing: MissingPackData): Promise<void> => {
        if (missing.manifest) {
          await loadManifest(missing.manifest);
          return;
        }

        await Promise.all(missing.pages.map(loadPage));
      },
  ),
]);
