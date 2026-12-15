import { dualBrowserConfig } from '@dev/vitest-config/browser-dual';

// Most of the way through its port to Solid 2: every test runs on both
// versions, apart from the ones listed here. See `docs/solid-2.md`.
export default dualBrowserConfig({
  solid2Exclude: [
    // Waiting on a router for Solid 2. Not only skipped: a test file
    // that fails to import raises Vite's error overlay, which then
    // swallows the clicks of every file after it.
    'src/components/tab-nav/**/*.test.browser.{ts,tsx}',
  ],
});
