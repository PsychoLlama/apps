/// <reference types="@dev/vite-plugin-icon-packs/types" />

import { untrack } from 'solid-js';
import { assert } from '@lib/assert';
import { gather, seq, task, type ValueOf } from '@lib/effects';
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
  $packCache,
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

const manifestInputs = gather([$picker, $packCache, $manifestLoaded]);

/**
 * Load a pack's manifest — names plus chunk URLs — into `$picker`.
 * Fetched once per pack: callers that ask while it's on its way share
 * the request.
 */
export const $loadManifest = seq([
  manifestInputs,
  task(([picker, cache, manifestLoaded]: ValueOf<typeof manifestInputs>) => {
    // One object for the life of the cell, changed in place.
    const { manifestRequests } = untrack(cache);

    return (pack: IconPackSummary): Promise<IconPackManifest> => {
      const cached = picker.manifests[pack.id];
      if (cached) return Promise.resolve(cached);

      const pending = manifestRequests.get(pack.id);
      if (pending) return pending;

      const request = fetchJson<IconPackManifest>(pack.manifestUrl).then(
        (manifest) => {
          manifestLoaded(manifest);

          return manifest;
        },
      );
      manifestRequests.set(pack.id, request);

      return request;
    };
  }),
]);

const pageInputs = gather([$packCache, $pageIngested]);

/**
 * Load one body chunk into the entry cache. Fetched once per chunk:
 * every caller gets the same request, so one that wants a specific icon
 * can read it back once this settles.
 */
export const $loadPage = seq([
  pageInputs,
  task(([cache, pageIngested]: ValueOf<typeof pageInputs>) => {
    // One object for the life of the cell, changed in place.
    const { pageRequests } = untrack(cache);

    return (request: IconPageRequest): Promise<void> => {
      const requests = pageRequests.get(request.packId) ?? new Map();
      pageRequests.set(request.packId, requests);

      const pending = requests.get(request.pageUrl);
      if (pending) return pending;

      const loading = fetchJson<IconEntry[]>(request.pageUrl).then((entries) =>
        pageIngested({ ...request, entries }),
      );
      requests.set(request.pageUrl, loading);

      return loading;
    };
  }),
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
