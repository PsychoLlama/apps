import type { OfflineManifest } from '@dev/vite-plugin-service-worker/types';
import { CACHE_LOCK, CACHE_NAME, cacheKey } from '../cache';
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

const keysOf = (...manifests: OfflineManifest[]) =>
  new Set(
    manifests.flatMap((manifest) =>
      Object.keys(manifest.assets).map((path) => cacheKey(manifest, path)),
    ),
  );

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

    const cache = await caches.open(CACHE_NAME);
    await Promise.all(
      Array.from(keysOf(v1, v2), (key) => cache.put(key, new Response())),
    );

    return {
      cached: async () =>
        new Set((await cache.keys()).map((request) => request.url)),
    };
  };

  afterEach(async () => {
    vi.unstubAllGlobals();
    await caches.delete(CACHE_NAME);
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
