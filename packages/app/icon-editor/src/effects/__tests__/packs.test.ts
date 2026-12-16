import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { $packCache, $picker, entryKey } from '../../state';
import {
  $loadManifest,
  $loadMissingPackData,
  $loadPage,
  $packIndex,
} from '../packs';
import {
  MANIFEST_URL,
  PAGE_URLS,
  sampleManifest,
  samplePack,
  serveAssets,
} from './assets';

describe('$packIndex', () => {
  it('lands the catalog in the picker', async () => {
    serveAssets();
    await using effects = createTestController();
    const picker = effects.run($picker);

    const packs = await effects.run($packIndex);

    flush();
    expect(packs).toEqual([samplePack]);
    expect(picker.packs).toEqual([samplePack]);
  });

  it('fetches once for every holder', async () => {
    const fetch = serveAssets();
    await using effects = createTestController();

    await Promise.all([effects.run($packIndex), effects.run($packIndex)]);

    flush();
    expect(fetch).toHaveBeenCalledOnce();
  });
});

describe('$loadManifest', () => {
  it('lands the manifest', async () => {
    serveAssets();
    await using effects = createTestController();
    const picker = effects.run($picker);
    const loadManifest = effects.run($loadManifest);

    await expect(loadManifest(samplePack)).resolves.toEqual(sampleManifest);
    flush();
    expect(picker.manifests).toEqual({ mdi: sampleManifest });
  });

  it('shares one request between callers asking at once', async () => {
    const fetch = serveAssets();
    await using effects = createTestController();
    const loadManifest = effects.run($loadManifest);

    const manifests = await Promise.all([
      loadManifest(samplePack),
      loadManifest(samplePack),
    ]);

    expect(manifests).toEqual([sampleManifest, sampleManifest]);
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('skips the fetch once the manifest is in state', async () => {
    const fetch = serveAssets();
    await using effects = createTestController();
    const loadManifest = effects.run($loadManifest);

    await loadManifest(samplePack);
    await loadManifest(samplePack);

    flush();
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('fails loudly when an asset is missing', async () => {
    serveAssets();
    await using effects = createTestController();
    const loadManifest = effects.run($loadManifest);

    await expect(
      loadManifest({ ...samplePack, manifestUrl: '/missing.json' }),
    ).rejects.toThrow('/missing.json');
  });
});

describe('$loadPage', () => {
  it('lands a chunk’s bodies in the entry cache', async () => {
    serveAssets();
    await using effects = createTestController();
    const cache = effects.run($packCache);
    const loadPage = effects.run($loadPage);

    await loadPage({ packId: 'mdi', pageUrl: PAGE_URLS[0] });

    flush();
    expect([...cache().entries.keys()]).toEqual([
      entryKey('mdi', 'cog'),
      entryKey('mdi', 'home'),
    ]);
  });

  it('skips a chunk already asked for', async () => {
    const fetch = serveAssets();
    await using effects = createTestController();
    const loadPage = effects.run($loadPage);
    const request = { packId: 'mdi', pageUrl: PAGE_URLS[0] };

    await Promise.all([loadPage(request), loadPage(request)]);

    flush();
    expect(fetch).toHaveBeenCalledOnce();
  });
});

describe('$loadMissingPackData', () => {
  it('loads the manifest alone while it’s missing', async () => {
    const fetch = serveAssets();
    await using effects = createTestController();
    const loadMissing = effects.run($loadMissingPackData);

    await loadMissing({ manifest: samplePack, pages: [] });

    flush();
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([MANIFEST_URL]);
  });

  it('loads every missing chunk', async () => {
    serveAssets();
    await using effects = createTestController();
    const cache = effects.run($packCache);
    const loadMissing = effects.run($loadMissingPackData);

    await loadMissing({
      manifest: undefined,
      pages: PAGE_URLS.map((pageUrl) => ({ packId: 'mdi', pageUrl })),
    });

    expect(cache().entries.size).toBe(3);
  });
});
