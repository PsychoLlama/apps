import type { OfflineManifest } from '@dev/vite-plugin-service-worker/types';
import { cacheKey, hashedFileKey } from '../cache';

const manifest: OfflineManifest = {
  assets: {
    '/404.html': 'sha256-4/4=',
    '/assets/app-abc.js': 'sha256-app',
    '/assets/[id]-def.js': 'sha256-id',
  },
  hashedDir: '/assets/',
  redirects: [],
};

const pathOf = (key: string) => new URL(key).pathname;

describe('cacheKey', () => {
  it('keys hashed files by path', () => {
    expect(pathOf(cacheKey(manifest, '/assets/app-abc.js'))).toBe(
      '/assets/app-abc.js',
    );
  });

  it('keys other files by integrity hash', () => {
    expect(pathOf(cacheKey(manifest, '/404.html'))).toBe('/sha256-4%2F4%3D');
  });

  it('gives a hashed file the same key without its manifest', () => {
    for (const path of ['/assets/app-abc.js', '/assets/[id]-def.js']) {
      expect(hashedFileKey(path)).toBe(cacheKey(manifest, path));
    }
  });
});
