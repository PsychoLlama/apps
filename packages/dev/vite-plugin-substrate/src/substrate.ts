import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { resolve } from 'node:path';
import {
  PageFileSystemRouter,
  type BaseFileSystemRouter,
} from 'filesystem-routing';
import { DEFAULT_EXTENSIONS, fileRoutes } from 'filesystem-routing/vite';
import Icons from 'unplugin-icons/vite';
import type { Plugin, PluginOption } from 'vite';
import { assertHashedAssets } from '@dev/vite-plugin-assert-hashed-assets';
import { gitignore } from '@dev/vite-plugin-gitignore';
import { headers, type HeadersConfig } from '@dev/vite-plugin-headers';
import { inlineScript } from '@dev/vite-plugin-inline-script';
import { instrumentationScope } from '@dev/vite-plugin-instrumentation-scope';
import { planRoutes, prerender } from '@dev/vite-plugin-prerender';
import { pwaManifest, type PwaManifestConfig } from '@dev/vite-plugin-pwa';
import { redirects, type RedirectsConfig } from '@dev/vite-plugin-redirects';
import {
  serviceWorker,
  type ServiceWorkerConfig,
} from '@dev/vite-plugin-service-worker';
import { svgToPng } from '@dev/vite-plugin-svg-to-png';
import { browserLogs } from './browser-logs.ts';
import { outputDirs } from './output.ts';
import { solid, solidStart, watchSolidErrors } from './solid.ts';

/** A library, built with plain Solid. Also what vitest runs under. */
export interface PackageOptions {
  type?: 'package';
}

/**
 * A deployed app, built with Solid's Vite plugin in start mode. The app
 * is `src/app.tsx`, rendered inside `src/document.tsx`, and every page
 * under `src/routes` is prerendered to static HTML.
 */
export interface AppOptions {
  type: 'app';

  /** Emit a web app manifest with raster icons. */
  pwa?: PwaManifestConfig;

  /** Serve and build a service worker at `/service-worker.js`. */
  serviceWorker?: ServiceWorkerConfig;

  /**
   * Rules for Cloudflare's `_redirects`, matched ahead of the rewrites
   * that routes with params get on their own. Builds only.
   */
  redirects?: RedirectsConfig;

  /**
   * More rules for Cloudflare's `_headers`, after the headers plugin's
   * defaults (immutable hashed assets). Builds only.
   */
  headers?: HeadersConfig;
}

export type SubstrateOptions = PackageOptions | AppOptions;

/**
 * The plugin pipeline every package builds with: git-aware file
 * watching, instrumentation scopes, Solid, vanilla-extract, icon
 * components, `?to-png=<size>` SVG imports and `?inline-script` head
 * scripts. Apps build in Solid's start mode, add the `virtual:file-routes`
 * manifest, prerender their pages, and can opt into a PWA manifest,
 * service worker and redirects. Apps always get `_headers`
 * with the house cache policy, and their dev servers print browser logs.
 * Package-specific plugins go alongside it.
 */
export const substrate = (options: SubstrateOptions = {}): PluginOption[] => {
  const app = options.type === 'app' ? options : undefined;

  /**
   * One scan of `src/routes`, shared by the manifest, the prerenderer and
   * the rewrites its shells need. Resolved from the working directory.
   */
  const routes =
    app &&
    new PageFileSystemRouter({
      dir: resolve('src/routes'),
      extensions: DEFAULT_EXTENSIONS,
    });

  return [
    gitignore(),
    instrumentationScope(),

    // Serves the `src/routes` manifest from `virtual:file-routes`.
    routes && fileRoutes({ router: routes, buildInputs: 'client' }),
    app ? solidStart() : solid(),
    svgToPng(),

    // Render-blocking budget per inlined script. The ceiling is a tripwire
    // for accidental bloat, e.g. an import that pulls a `.css.ts` module's
    // runtime registration into a head script.
    inlineScript({ maxBytes: 2048 }),
    app?.pwa && pwaManifest(app.pwa),

    // Ahead of the service worker, whose offline manifest lists the
    // prerendered pages.
    routes && prerender({ routes, watchErrors: watchSolidErrors }),
    app?.serviceWorker && serviceWorker(app.serviceWorker),
    routes && appRedirects(routes, app.redirects),
    app && headers(app.headers),
    vanillaExtractPlugin(),
    Icons({ compiler: 'solid' }),
    assertHashedAssets(),
    app && outputDirs(),
    app && browserLogs(),
  ];
};

/**
 * The app's own rules, then a rewrite per prerendered shell. No plugin,
 * and so no `_redirects`, when there are neither.
 */
const appRedirects = async (
  routes: BaseFileSystemRouter,
  config: RedirectsConfig = { rules: [] },
): Promise<Plugin | false> => {
  const { rewrites } = await planRoutes(routes);
  const rules = [...config.rules, ...rewrites];

  return rules.length > 0 && redirects({ rules });
};
