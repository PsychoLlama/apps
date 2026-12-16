import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vitest/config';

// Stands alone until a second package targets Solid 2. The shared
// `@dev/vitest-config` presets compile through `substrate()`, which is
// still Solid 1.

// As in the shared presets: one timezone everywhere, and a budget tight
// enough to surface accidental slowness.
const shared = {
  globals: true,
  env: { TZ: 'UTC' },
  testTimeout: 5_000,
};

// Tests that render the way a prerender does. They run against Solid's
// server build, which the browser tests never load.
const prerender = 'src/**/*.prerender.test.{ts,tsx}';

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [solid()],
        test: {
          ...shared,
          name: 'unit',
          environment: 'jsdom',
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: [prerender],
        },
      },
      {
        plugins: [solid({ ssr: true })],
        test: {
          ...shared,
          name: 'prerender',
          environment: 'node',
          include: [prerender],
        },
      },
    ],
  },
});
