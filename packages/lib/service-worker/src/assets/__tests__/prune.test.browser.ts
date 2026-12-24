import type { OfflineManifest } from '@dev/vite-plugin-service-worker/types';
import { CACHE_LOCK, CACHE_NAMES, entryFor, writeEntry } from '../cache';
import { prune } from '../prune';

const build = (id: string): OfflineManifest => ({
  assets: {
    '/404.html': `sha256-404-${id}`,
    [`/assets/app-${id}.js`]: `sha256-app-${id}`,
    '/assets/logo-abc.svg': 'sha256-logo',
  },
  hashedDir: '/assets/',
  redirects: [],
});

const v1 = build('v1');
const v2 = build('v2');

const entriesOf = (...manifests: OfflineManifest[]) =>
  manifests.flatMap((manifest) =>
    Object.keys(manifest.assets).map((path) => entryFor(manifest, path)),
  );

const keysOf = (...manifests: OfflineManifest[]) =>
  new Set(entriesOf(...manifests).map((entry) => entry.key));

const readKeys = async (cacheName: string) => {
  const cache = await caches.open(cacheName);
  return (await cache.keys()).map((request) => request.url);
};

describe('prune', () => {
  // The suite runs in a page, so stand in for what only a worker has.
  const setup = async ({
    tabs = 0,
    waiting = false,
  }: { tabs?: number; waiting?: boolean } = {}) => {
    vi.stubGlobal('clients', {
      matchAll: () => Promise.resolve(Array.from({ length: tabs })),
    });
    vi.stubGlobal('registration', {
      installing: null,
      waiting: waiting ? {} : null,
    });

    await Promise.all(
      entriesOf(v1, v2).map((entry) => writeEntry(entry, new Response())),
    );

    return {
      cached: async () =>
        new Set((await Promise.all(CACHE_NAMES.map(readKeys))).flat()),
    };
  };

  afterEach(async () => {
    vi.unstubAllGlobals();
    await Promise.all(CACHE_NAMES.map((name) => caches.delete(name)));
  });

  it('deletes what only older builds had', async () => {
    const { cached } = await setup();
    await prune(v2);
    expect(await cached()).toEqual(keysOf(v2));
  });

  it('keeps everything while a tab is open', async () => {
    const { cached } = await setup({ tabs: 1 });
    await prune(v2);
    expect(await cached()).toEqual(keysOf(v1, v2));
  });

  it('keeps the files of an update that is waiting', async () => {
    const { cached } = await setup({ waiting: true });
    await prune(v1);
    expect(await cached()).toEqual(keysOf(v1, v2));
  });

  it('keeps the files of an update that is downloading', async () => {
    const { cached } = await setup();
    await navigator.locks.request(CACHE_LOCK, () => prune(v1));
    expect(await cached()).toEqual(keysOf(v1, v2));
  });
});
