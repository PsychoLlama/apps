import solid from '@solidjs/vite-plugin';
import unitConfig from '@dev/vitest-config/unit';
import { defineConfig, mergeConfig } from 'vitest/config';

// Tests that render the way a prerender does. They run against Solid's
// server build, which the browser tests never load.
const prerender = 'src/**/*.prerender.test.{ts,tsx}';

export default defineConfig({
  test: {
    projects: [
      mergeConfig(unitConfig, defineConfig({ test: { exclude: [prerender] } })),
      {
        // Stands alone: the shared presets compile for the browser.
        plugins: [solid({ ssr: true })],
        test: {
          name: 'prerender',
          globals: true,
          environment: 'node',
          include: [prerender],

          // As in the shared presets: one timezone everywhere, and a
          // budget tight enough to surface accidental slowness.
          env: { TZ: 'UTC' },
          testTimeout: 5_000,
        },
      },
    ],
  },
});
