import { dualUnitConfig } from '@dev/vitest-config/unit-dual';

// Most of the way through its port to Solid 2: every test runs on both
// versions, apart from the ones listed here. See `docs/solid-2.md`.
export default dualUnitConfig({
  solid2Exclude: [
    // Waiting on a router for Solid 2.
    'src/components/{link,link-button,tab-nav}/**/*.test.{ts,tsx}',
  ],
});
