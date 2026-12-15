import { dualUnitConfig } from '@dev/vitest-config/unit-dual';

// Part of the way through its port to Solid 2: every test runs on both
// versions, apart from the ones listed here. See `docs/solid-2.md`.
export default dualUnitConfig({
  solid2Exclude: [
    // Waiting on `@solidjs/meta` for Solid 2.
    'src/components/**/*.test.{ts,tsx}',
  ],
});
