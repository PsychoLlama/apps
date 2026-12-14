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
import {
  solid,
  solid2,
  solidStart,
  type Configure,
  type SolidPluginOptions,
  type SolidStartPluginOptions,
} from './solid.ts';

/** Options for building with Solid 1. */
interface Solid1Options {
  /** The major version of Solid to build with. Always stated. */
  solidVersion: 1;

  /**
   * Edits `vite-plugin-solid` options, after the house defaults. In apps,
   * these are SolidStart's `solid` options, edited before `solidStart`
   * runs, though SolidStart overrides `ssr` and `extensions`.
   */
  solid?: Configure<SolidPluginOptions>;
}

/**
 * Options for building with Solid 2. The build sets the `solid2` export
 * condition, which selects the Solid 2 half of a package that runs on
 * both versions.
 */
interface Solid2Options {
  /** The major version of Solid to build with. Always stated. */
  solidVersion: 2;
}

/** A library, built with plain Solid. Also what vitest runs under. */
export type PackageOptions = (Solid1Options | Solid2Options) & {
  type?: 'package';
};

/**
 * A deployed app, built with SolidStart. Every page under `src/routes`
 * is prerendered to static HTML.
 *
 * Solid 1 only for now. SolidStart has no release for Solid 2.
 */
export interface AppOptions extends Solid1Options {
  type: 'app';

  /**
   * Edits SolidStart options, after the house defaults (dev overlay off).
   * Its file router and server environments expect an `src/app.tsx`, and
   * don't run under vitest.
   */
  solidStart?: Configure<SolidStartPluginOptions>;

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
   * defaults (immutable `/_build/*`). Builds only.
   */
  headers?: HeadersConfig;
}

export type SubstrateOptions = PackageOptions | AppOptions;

/**
 * The plugin pipeline every package builds with: git-aware file
 * watching, instrumentation scopes, Solid, vanilla-extract, icon
 * components, `?to-png=<size>` SVG imports and `?inline-script` head
 * scripts. Apps swap Solid for SolidStart, add the `virtual:file-routes`
 * manifest, prerender their pages, and can opt into a PWA manifest,
 * service worker and redirects. Apps always get `_headers`
 * with the house cache policy, and their dev servers print browser logs.
 * Package-specific plugins go alongside it.
 */
export const substrate = (options: SubstrateOptions): PluginOption[] => {
  const app = options.type === 'app' ? options : undefined;

  /** The Solid compiler, for whichever version was asked for. */
  const compiler = app
    ? solidStart(app.solid, app.solidStart)
    : options.solidVersion === 2
      ? solid2()
      : solid(options.solid);

  /**
   * One scan of `src/routes`, shared by the manifest, the prerenderer and
   * the rewrites its shells need. Resolved from the working directory,
   * as SolidStart does.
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

    // Serves the `src/routes` manifest from `virtual:file-routes`, for
    // apps moving off SolidStart's `<FileRoutes />`. Ahead of SolidStart:
    // its lazy-asset plugin appends an `id$$` export to route modules,
    // which the `?pick=` transform here strips if it runs second,
    // silently dropping per-route CSS and preload links.
    routes && fileRoutes({ router: routes, buildInputs: 'client' }),
    compiler,
    svgToPng(),

    // Render-blocking budget per inlined script. The ceiling is a tripwire
    // for accidental bloat, e.g. an import that pulls a `.css.ts` module's
    // runtime registration into a head script.
    inlineScript({ maxBytes: 2048 }),
    app?.pwa && pwaManifest(app.pwa),

    // Ahead of the service worker, whose offline manifest lists the
    // prerendered pages.
    routes && prerender({ routes }),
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
