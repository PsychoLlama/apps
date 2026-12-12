import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vitest/config';

// Stands alone until a second package targets Solid 2. The shared
// `@dev/vitest-config` presets compile through `substrate()`, which is
// still Solid 1.
export default defineConfig({
  plugins: [solid()],
  test: {
    name: 'unit',
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],

    // As in the shared presets: one timezone everywhere, and a budget
    // tight enough to surface accidental slowness.
    env: { TZ: 'UTC' },
    testTimeout: 5_000,
    typecheck: { enabled: true },
  },
});
