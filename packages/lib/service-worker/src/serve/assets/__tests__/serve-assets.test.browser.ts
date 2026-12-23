import type { OfflineManifest } from '@dev/vite-plugin-service-worker/types';
import { CACHE_NAME, cacheKey } from '../../../assets/cache';
import { serveAssets } from '../serve-assets';

const build = (id: string): OfflineManifest => ({
  assets: {
    '/404.html': `sha256-404-${id}`,
    '/index.html': `sha256-index-${id}`,
    [`/assets/app-${id}.js`]: `sha256-app-${id}`,
  },
  hashedDir: '/assets/',
  redirects: [],
});

const v1 = build('v1');
const v2 = build('v2');

describe('serveAssets', () => {
  beforeEach(async () => {
    const cache = await caches.open(CACHE_NAME);

    for (const [id, manifest] of Object.entries({ v1, v2 })) {
      for (const path of Object.keys(manifest.assets)) {
        await cache.put(
          cacheKey(manifest, path),
          new Response(`${id} ${path}`),
        );
      }
    }
  });

  afterEach(async () => {
    await caches.delete(CACHE_NAME);
  });

  const get = async (manifest: OfflineManifest, path: string) => {
    const response = await serveAssets(manifest)(
      new Request(new URL(path, location.origin)),
    );

    return { status: response.status, body: await response.text() };
  };

  it("serves its own build's pages", async () => {
    expect((await get(v1, '/')).body).toBe('v1 /index.html');
    expect((await get(v2, '/')).body).toBe('v2 /index.html');
  });

  it("serves an older build's hashed files", async () => {
    expect(await get(v2, '/assets/app-v1.js')).toEqual({
      status: 200,
      body: 'v1 /assets/app-v1.js',
    });
  });

  it('serves the 404 page for a file no build has', async () => {
    expect(await get(v2, '/assets/app-v0.js')).toEqual({
      status: 404,
      body: 'v2 /404.html',
    });
  });
});
