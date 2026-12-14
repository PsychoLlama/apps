import { dualUnitConfig } from '@dev/vitest-config/unit-dual';

// The stand-ins under `src/v1` are tested on Solid 1 alone: Solid 2
// needs none. The tests beside `src` cover the package as a whole, and
// run on both.
export default dualUnitConfig({
  solid2Include: ['src/__tests__/**/*.test.{ts,tsx}'],
});
