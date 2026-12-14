import { dualUnitConfig } from '@dev/vitest-config/unit-dual';

// Most of the way through its port to Solid 2: every test runs on both
// versions, apart from the ones listed here. See `docs/solid-2.md`.
export default dualUnitConfig({
  solid2Exclude: [
    // The window writes its tether state while it renders, which Solid 2
    // refuses.
    'src/components/_internal/floating-ui/__tests__/floating-ui.test.tsx',
    'src/components/tooltip/__tests__/tooltip.test.tsx',

    // Exit motion settles differently.
    'src/components/_internal/__tests__/presence.test.tsx',
    'src/components/_internal/__tests__/visibility.test.tsx',

    // Waiting on a router for Solid 2.
    'src/components/{link,link-button,tab-nav}/**/*.test.{ts,tsx}',
  ],
});
