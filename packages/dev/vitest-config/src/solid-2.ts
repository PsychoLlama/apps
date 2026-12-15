import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

/**
 * Solid 2's packages, as an import names them: the package itself, or
 * a path beneath it.
 */
const SOLID_2 =
  /^(?:solid-js|@solidjs\/web|@solidjs\/meta|@solidjs\/router|@solidjs\/testing-library)(?:\/|$)/;

/**
 * The ones Vite must not bundle ahead of time. The testing library
 * stays bundled: its own dependencies are CommonJS and need it.
 */
const UNBUNDLED = ['solid-js', '@solidjs/web'];

/** Imports from here resolve to this package's copies, which are Solid 2. */
const anchor = fileURLToPath(import.meta.url);

/**
 * Resolve every import of Solid to this package's Solid 2, whoever
 * imports it.
 *
 * A package that runs on both versions depends on Solid 1, so its own
 * imports would otherwise find Solid 1 while it is under test for
 * Solid 2. Owning Solid 2 here keeps a second copy out of each such
 * package.
 */
export const resolveSolid2 = (): Plugin => ({
  name: 'vitest-config:resolve-solid-2',
  enforce: 'pre',
  config: {
    // Solid's plugin dedupes its packages, which makes Vite resolve
    // them from the root project whoever imports them. Here the root is
    // the package under test, and its Solid is Solid 1. Runs last, to
    // undo what the plugin asked for.
    order: 'post',
    handler(config) {
      const { resolve, optimizeDeps } = config;
      const notSolid = (name: string): boolean => !SOLID_2.test(name);

      if (resolve?.dedupe) resolve.dedupe = resolve.dedupe.filter(notSolid);

      // In the browser Vite bundles dependencies ahead of time, and
      // resolves the ones it is told to include from the root project
      // as well. Kept out of the bundle, they resolve through this
      // plugin instead, and a late discovery can't reload a test.
      config.optimizeDeps = {
        ...optimizeDeps,
        include: optimizeDeps?.include?.filter(notSolid),
        exclude: [...(optimizeDeps?.exclude ?? []), ...UNBUNDLED],
      };
    },
  },
  resolveId(source, _importer, options) {
    if (!SOLID_2.test(source)) return null;

    return this.resolve(source, anchor, { ...options, skipSelf: true });
  },
});
