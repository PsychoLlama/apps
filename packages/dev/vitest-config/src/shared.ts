/**
 * Shared Vitest building blocks for the workspace's test suites.
 *
 * Both suites are split per package: each package owns a `vitest.unit.config.ts`
 * and/or `vitest.browser.config.ts` re-exporting `@dev/vitest-config/unit` or
 * `@dev/vitest-config/browser` (the latter run under `chromium-lock`), so turbo
 * caches and reruns tests per package instead of the whole monorepo on every
 * change.
 */

import { defineConfig, type ViteUserConfig } from 'vitest/config';
import { substrate } from '@dev/vite-plugin-substrate';
import { resolveSolid2 } from './solid-2.ts';

/** The major versions of Solid a suite can run on. */
export type SolidVersion = 1 | 2;

/**
 * Defaults every suite layers its own settings onto with `mergeConfig`,
 * for one version of Solid.
 */
export const sharedConfig = (solidVersion: SolidVersion): ViteUserConfig =>
  defineConfig({
    plugins: [
      // Transform source exactly the way the apps build it.
      // Spelled out per version: the options are a union keyed on it.
      substrate(solidVersion === 2 ? { solidVersion: 2 } : { solidVersion: 1 }),
      solidVersion === 2 && resolveSolid2(),
    ],
    test: {
      globals: true,

      // Pin suites to UTC so anything touching `Date`/`Intl` behaves
      // identically across dev machines and CI, independent of the host's
      // local timezone.
      env: { TZ: 'UTC' },

      // Default is 15s. Tighter budget surfaces accidental slowness (e.g.
      // tests waiting on Playwright actionability checks against an
      // unactionable element) before it racks up wall-clock. The slowest
      // legitimate test is well under 1s; 5s leaves an order of magnitude
      // of headroom.
      testTimeout: 5_000,
      server: {
        deps: {
          // Inline `@solidjs/*` so Vite compiles the raw `.jsx` they publish
          // under their `"solid"` export condition. Upstream:
          // https://github.com/solidjs/vite-plugin-solid/issues/157
          inline: [/@solidjs\//],
        },
      },

      // Vitest checks types with the package's own `tsconfig.json`, which
      // is Solid 1's. Solid 2 has a typecheck of its own.
      typecheck: { enabled: solidVersion === 1 },
    },
  });
