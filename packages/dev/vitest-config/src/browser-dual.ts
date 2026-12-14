/**
 * The browser suite for a package that runs on both Solid 1 and
 * Solid 2: every test twice, as two Vitest projects under the package's
 * one `test:browser` script. The browser counterpart of `./unit-dual`.
 */

import { defineConfig, type ViteUserConfig } from 'vitest/config';
import { browserConfig } from './browser.ts';
import { narrow, type DualOptions } from './unit-dual.ts';

/** The browser suite on both versions of Solid. */
export const dualBrowserConfig = (options: DualOptions = {}): ViteUserConfig =>
  defineConfig({
    test: {
      projects: [
        narrow(browserConfig(1), { exclude: options.solid1Exclude }),
        narrow(browserConfig(2), {
          include: options.solid2Include,
          exclude: options.solid2Exclude,
        }),
      ],
    },
  });

export default dualBrowserConfig();
