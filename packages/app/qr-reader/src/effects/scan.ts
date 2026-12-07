import { collect } from '@lib/effects';
import { createLogger } from '@lib/observability';
import type { Navigator } from '@solidjs/router';
import { launchScanTarget, vibrate } from '../platform/device';
import { resultHref } from '../scan-url';
import { $scanStopped } from '../state';
import type { ScanResult } from '../worker/rpc';
import { $recordScan } from './history';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/** A short haptic pulse (ms) confirming a recognized code. */
const SCAN_HAPTIC_MS = 40;

/**
 * Finalize a scan on the first hit:
 *
 * 1. Buzz, as tactile confirmation.
 * 2. Add the code to the scan history. Not awaited: the result shows
 *    whether or not the write lands.
 * 3. End the session, which releases the camera. Holding it open behind
 *    the result would leave the hardware (and its recording indicator)
 *    running with no visible stop control.
 * 4. Auto-launch the code's link, where that's safe and wanted. A link
 *    into our own origin is where the scan was headed, so it takes the
 *    place of the result page.
 * 5. Otherwise, go to the code's result page.
 *
 * Takes the router's navigator from the caller.
 *
 * Logs the `format` (e.g. `"QR_CODE"`), never the decoded payload: the
 * contents stay off every diagnostic surface. The history keeps them, on
 * this device only.
 */
export const $finishScan = collect(
  [$scanStopped, $recordScan],
  (scanStopped, recordScan) => (result: ScanResult, navigate: Navigator) => {
    vibrate(SCAN_HAPTIC_MS);
    void recordScan(result);

    logger.info('Recognized a code.', { format: result.format });
    scanStopped();

    if (!launchScanTarget(result, navigate)) navigate(resultHref(result));
  },
);
