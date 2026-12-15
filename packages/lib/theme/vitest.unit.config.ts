import { dualUnitConfig } from '@dev/vitest-config/unit-dual';

// Runs on both Solid versions. Where the two differ, each has a `v1` or
// a `v2` folder of its own, tests included. See `docs/solid-2.md`.
export default dualUnitConfig({
  solid1Exclude: ['src/**/v2/**/*.test.{ts,tsx}'],
  solid2Exclude: ['src/**/v1/**/*.test.{ts,tsx}'],
});
