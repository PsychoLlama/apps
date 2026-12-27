import { join } from 'node:path';
import type { CompiledRedirectRule } from '@dev/vite-plugin-redirects/api';
import { SERVICE_WORKER_FILE_NAME } from '../constants.ts';
import type { OfflineManifest, OfflineRedirectRule } from '../types.d.ts';
import { injectManifest } from './inject.ts';
import { generateAssets } from './assets.ts';

/**
 * Builds an offline manifest with SRI hashes for everything in
 * `publicDir`, and injects it into the built service worker there. Call
 * it once the directory is final, prerendered pages included.
 *
 * `assetsDir` is Vite's `build.assetsDir`, relative to `publicDir`.
 */
export const writeOfflineManifest = async (
  publicDir: string,
  assetsDir: string,
  redirects: CompiledRedirectRule[],
) => {
  const exclude = [
    // Cloudflare reads these as config; they're never served.
    '_headers',
    '_redirects',

    // Injection changes its bytes, and the browser updates it on its own.
    SERVICE_WORKER_FILE_NAME,
  ];

  const manifest: OfflineManifest = {
    assets: await generateAssets(publicDir, exclude),
    hashedDir: `/${assetsDir}/`,
    redirects: redirects.map(toOfflineRule),
  };

  await injectManifest(join(publicDir, SERVICE_WORKER_FILE_NAME), manifest);
};

const toOfflineRule = ([
  regexes,
  ...rest
]: CompiledRedirectRule): OfflineRedirectRule => [regexes.pathname, ...rest];
