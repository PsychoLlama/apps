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
   * Tests to leave out on Solid 2: the ones not ported yet. For a
   * package most of the way through its port, where naming what is left
   * is shorter than naming what is done. The unit suite reads it; the
   * browser suite does not yet.
   */
  solid2Exclude?: string[];

  /**
   * Tests to leave out on Solid 1: the ones that only apply to Solid 2.
   * The unit suite reads it; the browser suite does not yet.
   */
  solid1Exclude?: string[];
}

/** One version's suite, narrowed to some of its tests. */
const narrow = (
  config: ViteUserConfig,
  { include, exclude }: { include?: string[]; exclude?: string[] },
): ViteUserConfig => ({
  ...config,
  test: {
    ...config.test,

    // Replaced, not merged: `mergeConfig` would add to the lists.
    ...(include && { include }),
    ...(exclude && { exclude: [...configDefaults.exclude, ...exclude] }),
  },
});

/** The unit suite on both versions of Solid. */
export const dualUnitConfig = (options: DualOptions = {}): ViteUserConfig => {
  return defineConfig({
    test: {
      projects: [
        narrow(unitConfig(1), { exclude: options.solid1Exclude }),
        narrow(unitConfig(2), {
          include: options.solid2Include,
          exclude: options.solid2Exclude,
        }),
      ],
    },
  });
};

export default mergeConfig(dualUnitConfig(), {});
