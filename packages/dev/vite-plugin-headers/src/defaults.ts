import type { HeadersRule } from './headers.ts';

const ONE_YEAR = 60 * 60 * 24 * 365; // seconds

/**
 * Rules every build gets, ahead of the configured ones.
 *
 * Takes the build's resolved `assetsDir` rather than naming a directory:
 * a pattern that matches nothing fails silently, leaving every asset to
 * revalidate on each load.
 */
export const defaultRules = (assetsDir: string): HeadersRule[] => [
  // Cache policy: files under Vite's assets directory are immutable and
  // cached indefinitely. Everything else needing a stable URL (`.html`,
  // `/manifest.webmanifest`) gets Cloudflare's default revalidation.
  //
  // Safe only because `assertHashedAssets` (in substrate) fails the build
  // if the bundle's filename templates lack a content hash.
  {
    pattern: `/${assetsDir}/*`,
    headers: {
      'Cache-Control': `public, immutable, max-age=${ONE_YEAR}`,
    },
  },
];
