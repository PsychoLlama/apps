import { gather, seq, task, type ValueOf } from '@lib/effects';
import { createLogger, toError } from '@lib/observability';
import type { Navigator } from '@solidjs/router';
import { $openExternalLink, $vibrate } from './device';
import { $readOpenLinks } from '../preferences/open-links';
import { resolveScanTarget } from '../viewer/links';
import { resultHref } from '../viewer/address';
import { $scanStopped } from './camera/camera';
import type { ScanResult } from '../../decoder-worker/rpc';
import { $recordCode } from '../history/history';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/** A short haptic pulse (ms) confirming a recognized code. */
const SCAN_HAPTIC_MS = 40;

const inputs = gather([
  $scanStopped,
  $recordCode,
  $readOpenLinks,
  $vibrate,
  $openExternalLink,
]);

/**
 * Finalize a scan on the first hit:
 *
 * 1. Buzz, as tactile confirmation.
 * 2. Add the code to the scan history. Not awaited: the result shows
 *    whether or not the write lands.
 * 3. End the session, which releases the camera. Holding it open behind
 *    the result would leave the hardware (and its recording indicator)
 *    running with no visible stop control.
 * 4. Go where the code leads. A link into our own origin, when links
 *    open on their own, is where the scan was headed: it takes the place
 *    of the result page. Everything else goes to the result page, and a
 *    link that opens on its own then opens from there, so Back returns
 *    to the result.
 *
 * Only a code that is a web link, and a safe one, ever opens (see
 * `resolveScanTarget`).
 *
 * Takes the router's navigator from the caller. Never rejects: a setting
 * that can't be read counts as off, which leaves the link on the result
 * page to tap.
 *
 * Logs the `format` (e.g. `"QR_CODE"`), never the decoded payload: the
 * contents stay off every diagnostic surface. The history keeps them, on
 * this device only.
 */
export const $finishScan = seq([
  inputs,
  task(
    ([
      scanStopped,
      recordCode,
      readOpenLinks,
      vibrate,
      openExternalLink,
    ]: ValueOf<typeof inputs>) =>
      async (result: ScanResult, navigate: Navigator): Promise<void> => {
        vibrate(SCAN_HAPTIC_MS);
        void recordCode({
          origin: 'scanned',
          text: result.text,
          format: result.format,
        });

        logger.info('Recognized a code.', { format: result.format });
        scanStopped();

        const opensLinks = await readOpenLinks().catch((error: unknown) => {
          logger.error('Failed to read the open-links setting.', {
            error: toError(error),
          });

          return false;
        });

        const target = opensLinks ? resolveScanTarget(result) : undefined;
        if (target?.kind === 'internal') {
          navigate(target.path);
          return;
        }

        const resultPage = resultHref(result, 'scan');
        navigate(resultPage);
        if (target) await openExternalLink(target.href, resultPage);
      },
  ),
]);
