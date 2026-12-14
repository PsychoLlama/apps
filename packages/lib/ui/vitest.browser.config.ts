import { dualBrowserConfig } from '@dev/vitest-config/browser-dual';

// Most of the way through its port to Solid 2: every test runs on both
// versions, apart from the ones listed here. See `docs/solid-2.md`.
export default dualBrowserConfig({
  solid2Exclude: [
    // Waiting on a router for Solid 2. Not only skipped: a test file
    // that fails to import raises Vite's error overlay, which then
    // swallows the clicks of every file after it.
    'src/components/tab-nav/**/*.test.browser.{ts,tsx}',

    // Exit motion settles differently.
    'src/components/_internal/__tests__/{presence,visibility}.test.browser.tsx',
    'src/components/dialog/**/*.test.browser.{ts,tsx}',

    // One test: the window keeps its tether after it is withdrawn.
    'src/components/_internal/floating-ui/__tests__/floating-ui.test.browser.tsx',

    // One test: `indeterminate` outlives a change to `checked`.
    'src/components/checkbox/**/*.test.browser.{ts,tsx}',

    // Three tests: slot content does not follow its prop.
    'src/components/text-field/**/*.test.browser.{ts,tsx}',
  ],
});
