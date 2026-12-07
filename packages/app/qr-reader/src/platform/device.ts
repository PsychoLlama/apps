/**
 * Fire a haptic pulse as tactile confirmation of a recognized code.
 * Guards on the Vibration API, which desktop browsers and iOS Safari
 * don't implement — a silent no-op there rather than a thrown call.
 */
export const vibrate = (pattern: VibratePattern): void => {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(pattern);
  }
};

/**
 * Whether the app is running as an installed app, in its own window, and
 * not in a browser tab.
 *
 * Tests the installable `display-mode`s the manifest can resolve to. iOS
 * reports it from Safari 15.4 on; an older home-screen app reads as a
 * tab, which is the cautious answer.
 */
export const inInstalledApp = (): boolean =>
  ['standalone', 'minimal-ui', 'fullscreen'].some(
    (mode) => window.matchMedia(`(display-mode: ${mode})`).matches,
  );

/** How often, and how many times, to look for the router's navigation. */
const SETTLE_POLL_MS = 10;
const SETTLE_POLLS = 100;

/**
 * Resolve once the address bar shows `address` (a path, with any query
 * and fragment). The router commits a navigation a beat after it's
 * asked. Gives up quietly after a second.
 */
const addressSettled = async (address: string): Promise<void> => {
  const { href } = new URL(address, window.location.href);

  for (let poll = 0; poll < SETTLE_POLLS; poll += 1) {
    if (window.location.href === href) return;
    await new Promise((resolve) => setTimeout(resolve, SETTLE_POLL_MS));
  }
};

/**
 * Open a scanned link that leads off our origin, once the app has
 * arrived at `from`, the page it was just sent to.
 *
 * The installed app hands the link to the browser in a new tab and stays
 * put. A browser tab follows it in place: a tab opened with no click
 * behind it is a popup, and popups get blocked. Waiting for `from` is
 * what makes Back return there, and not to the page before it.
 *
 * The caller vouches for the address (see `resolveScanTarget`).
 */
export const openExternalLink = async (
  href: string,
  from: string,
): Promise<void> => {
  if (inInstalledApp()) {
    window.open(href, '_blank', 'noopener,noreferrer');
    return;
  }

  await addressSettled(from);
  window.location.assign(href);
};
