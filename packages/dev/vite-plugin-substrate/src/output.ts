import type { Plugin } from 'vite';

/**
 * Where app builds land. `.output/public` is the directory Wrangler
 * deploys as static assets; the server build beside it only exists to
 * prerender pages into it.
 */
export const outputDirs = (): Plugin => ({
  name: 'substrate:output-dirs',

  /** After Solid's plugin, whose own defaults this replaces. */
  config: () => ({
    environments: {
      client: { build: { outDir: '.output/public' } },
      ssr: { build: { outDir: '.output/server' } },
    },
  }),
});
