import { resolve } from 'node:path';
import { PageFileSystemRouter, stripRouteGroups } from 'filesystem-routing';
import { DEFAULT_EXTENSIONS, fileRoutes } from 'filesystem-routing/vite';
import { defineConfig } from 'vite';
import { substrate } from '@dev/vite-plugin-substrate';
import { DEFAULT_THEME_ID, THEME_COLORS } from '@lib/theme/constants';
import * as app from './src/constants';

// Manifest theme bakes in at build time — the spec has no light/dark
// variants, and browsers ignore `<meta name="theme-color">` for the
// install splash. Prefer the dark value: a dark-to-light flash is
// less jarring than the inverse, and the OLED case is the one users
// notice.
const manifestThemeColor = THEME_COLORS[DEFAULT_THEME_ID].dark;

const router = new PageFileSystemRouter({
  dir: resolve(import.meta.dirname, 'src/routes'),
  extensions: DEFAULT_EXTENSIONS,
});

// Every page without a param or catch-all. Listing them replaces link
// crawling, which misses pages nothing links to (`/result`).
const staticPages = (await router.getRoutes())
  .filter((route) => route.page && !/[:*]/.test(route.path))
  .map((route) => stripRouteGroups(route.path));

export default defineConfig({
  plugins: [
    // Ahead of substrate: SolidStart's lazy-asset plugin appends an `id$$`
    // export to route modules, and must run after the `?pick=` transform
    // or the export is tree-shaken away.
    fileRoutes({ router, buildInputs: 'client' }),
    substrate({
      type: 'app',
      nitro(options) {
        options.prerender.crawlLinks = false;
        options.prerender.routes = staticPages;
      },
      pwa: {
        icon: {
          src: resolve(import.meta.dirname, 'src/branding/brandmark.svg'),
          maskable: resolve(
            import.meta.dirname,
            'src/branding/brandmark-maskable.svg',
          ),
          sizes: [192, 512],
        },
        manifest: {
          id: '/',
          name: app.name,
          description: app.description,
          start_url: '/',
          scope: '/',
          display: 'standalone',
          theme_color: manifestThemeColor,
          background_color: manifestThemeColor,
        },
      },
      serviceWorker: {
        path: 'src/service-worker/index.ts',
      },
    }),
  ],
});
