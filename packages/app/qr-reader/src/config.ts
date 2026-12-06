import { defineConfig } from '@lib/runtime-config';

/**
 * Whether the reader opens the camera on its own when the app loads,
 * rather than waiting for a tap. Only takes effect once camera access has
 * been granted, so it never raises a permission prompt unasked.
 */
export const autoStart = defineConfig('@app/qr-reader:auto-start', {
  development: { enabled: true },
  staging: { enabled: true },
  production: { enabled: true },
});
