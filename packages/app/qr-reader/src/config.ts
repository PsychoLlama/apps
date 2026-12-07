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

/**
 * Whether a scanned link opens on its own, skipping the tap on its result
 * page. `null` means no choice has been made, and the app decides: on in
 * the installed app, where scanning is the whole job, and off in a
 * browser tab, where leaving the page is more of a surprise.
 */
export const openLinks = defineConfig<{ enabled: boolean | null }>(
  '@app/qr-reader:open-links',
  {
    development: { enabled: null },
    staging: { enabled: null },
    production: { enabled: null },
  },
);
