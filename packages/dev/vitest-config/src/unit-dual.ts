/**
 * The unit suite for a package that runs on both Solid 1 and Solid 2.
 * It runs every test twice, once on each, as two Vitest projects under
 * the package's one `test:unit` script.
 *
 * The package's source is the same for both. On Solid 2 it is compiled
 * by Solid 2's plugin with the `solid2` export condition set, and its
 * imports of Solid resolve to this package's Solid 2.
 */

import {
  configDefaults,
  defineConfig,
  mergeConfig,
  type ViteUserConfig,
} from 'vitest/config';
import { unitConfig } from './unit.ts';

/** What a package can change about its dual suite. */
export interface DualOptions {
  /**
   * The tests to run on Solid 2, in place of all of them. For a package
   * part of the way through its port, or one with tests that only
   * apply to Solid 1.
   */
  solid2Include?: string[];

  /**
   * Tests to leave out on Solid 1: the ones that only apply to Solid 2.
   * The unit suite reads it; the browser suite does not yet.
   */
  solid1Exclude?: string[];
}

/** The unit suite on both versions of Solid. */
export const dualUnitConfig = (options: DualOptions = {}): ViteUserConfig => {
  const solid1 = unitConfig(1);
  const solid2 = unitConfig(2);

  return defineConfig({
    test: {
      projects: [
        options.solid1Exclude
          ? {
              ...solid1,
              test: {
                ...solid1.test,
                exclude: [...configDefaults.exclude, ...options.solid1Exclude],
              },
            }
          : solid1,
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

export default mergeConfig(dualUnitConfig(), {});
