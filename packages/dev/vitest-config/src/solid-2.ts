import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

/**
 * Solid 2's packages, as an import names them: the package itself, or
 * a path beneath it.
 */
const SOLID_2 = /^(?:solid-js|@solidjs\/web|@solidjs\/testing-library)(?:\/|$)/;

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
      const { resolve } = config;
      if (!resolve?.dedupe) return;

      resolve.dedupe = resolve.dedupe.filter((name) => !SOLID_2.test(name));
    },
  },
  resolveId(source, _importer, options) {
    if (!SOLID_2.test(source)) return null;

    return this.resolve(source, anchor, { ...options, skipSelf: true });
  },
});
