import type { OfflineManifest } from '@dev/vite-plugin-service-worker/types';
import { entryFor, hashedFileEntry } from '../cache';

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

describe('entryFor', () => {
  it('keys hashed files by path', () => {
    const { key } = entryFor(manifest, '/assets/app-abc.js');
    expect(pathOf(key)).toBe('/assets/app-abc.js');
  });

  it('keys other files by integrity hash', () => {
    const { key } = entryFor(manifest, '/404.html');
    expect(pathOf(key)).toBe('/sha256-4%2F4%3D');
  });

  it('keeps the two kinds in separate caches', () => {
    expect(entryFor(manifest, '/assets/app-abc.js').cacheName).not.toBe(
      entryFor(manifest, '/404.html').cacheName,
    );
  });

  it('finds a hashed file without its manifest', () => {
    for (const path of ['/assets/app-abc.js', '/assets/[id]-def.js']) {
      expect(hashedFileEntry(path)).toEqual(entryFor(manifest, path));
    }
  });
});
