import { dualUnitConfig } from '@dev/vitest-config/unit-dual';

// Each half's own tests run on its version of Solid alone. The tests
// beside `src` cover the package as a whole, and run on both.
export default dualUnitConfig({
  solid1Exclude: ['src/v2/**'],
  solid2Include: [
    'src/__tests__/**/*.test.{ts,tsx}',
    'src/v2/**/*.test.{ts,tsx}',
  ],
});
