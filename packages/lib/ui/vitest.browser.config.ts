import { dualBrowserConfig } from '@dev/vitest-config/browser-dual';

// Part of the way through its port to Solid 2. See `docs/solid-2.md`.
export default dualBrowserConfig({
  solid2Include: [
    'src/components/{avatar,scroll-area}/**/*.test.browser.{ts,tsx}',
  ],
});
