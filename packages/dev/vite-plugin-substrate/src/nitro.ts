import {
  stripRouteGroups,
  type BaseFileSystemRouter,
} from 'filesystem-routing';
import type { NitroModule } from 'nitro/types';
import { nitro as nitroPlugin, type NitroPluginConfig } from 'nitro/vite';
import type { PluginOption } from 'vite';
import { pageNotFound } from '@dev/nitro-module-page-not-found';
import type { Configure } from './solid.ts';

/** Toggles for the house Nitro modules. Every module is on by default. */
export interface NitroModuleOptions {
  /** Emit the `/404` route as `/404.html` for Cloudflare's 404 handling. */
  pageNotFound?: { enable: boolean };
}

/**
 * Nitro options, with `modules` and `prerender` always present so
 * configure functions can extend the house defaults.
 */
export interface NitroOptions extends NitroPluginConfig {
  modules: NonNullable<NitroPluginConfig['modules']>;
  prerender: NonNullable<NitroPluginConfig['prerender']>;
}

/**
 * Nitro with the house defaults, for apps deployed as static assets on
 * Cloudflare.
 */
export const nitro = (
  configure: Configure<NitroOptions> | undefined,
  modules: NitroModuleOptions,
  routes: BaseFileSystemRouter,
): PluginOption => {
  const options: NitroOptions = {
    preset: 'static',

    // Cloudflare compresses on the fly and never serves precompressed
    // siblings, so `.br`/`.gz` copies would only upload as stray files.
    compressPublicAssets: false,

    // Prerender exactly the listed routes: `staticPages` supplies every
    // page with a fixed path, and apps add the rest. Fail on any non-OK
    // page, like one that rendered the error boundary.
    prerender: { crawlLinks: false, failOnError: true },

    modules: [staticPages(routes)],
  };

  if (modules.pageNotFound?.enable ?? true) {
    options.modules.push(pageNotFound());
  }

  configure?.(options);

  return nitroPlugin(options);
};

// Prerenders every page whose path has no param or catch-all. Those need
// a concrete value, which only the app can name.
const staticPages = (routes: BaseFileSystemRouter): NitroModule => ({
  name: 'static-pages',
  setup(nitro) {
    // Prerendering spins up a second nitro instance from the same config,
    // so this runs twice. Only the outer build collects routes.
    if (nitro.options.preset === 'nitro-prerender') return;

    nitro.hooks.hook('prerender:routes', async (prerendered) => {
      for (const route of await routes.getRoutes()) {
        if (!route.page || /[:*]/.test(route.path)) continue;

        // A nested index is `/logs/` and its layout `/logs`: one page.
        const path = stripRouteGroups(route.path).replace(/\/$/, '');
        prerendered.add(path || '/');
      }
    });
  },
});
