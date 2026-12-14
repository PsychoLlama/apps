/**
 * The browser suite for a package that runs on both Solid 1 and
 * Solid 2: every test twice, as two Vitest projects under the package's
 * one `test:browser` script. The browser counterpart of `./unit-dual`.
 */

import { defineConfig, type ViteUserConfig } from 'vitest/config';
import { browserConfig } from './browser.ts';
import type { DualOptions } from './unit-dual.ts';

/** The browser suite on both versions of Solid. */
export const dualBrowserConfig = (
  options: DualOptions = {},
): ViteUserConfig => {
  const solid2 = browserConfig(2);

  return defineConfig({
    test: {
      projects: [
        browserConfig(1),
        options.solid2Include
          ? // Replaced, not merged: `mergeConfig` would add to the list.
            {
              ...solid2,
              test: { ...solid2.test, include: options.solid2Include },
            }
          : solid2,
      ],
    },
  });
};

export default dualBrowserConfig();
