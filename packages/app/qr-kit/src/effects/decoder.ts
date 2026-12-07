import { pipe, resource } from '@lib/effects';
import { createLogger, toError } from '@lib/observability';
import {
  createDecoder,
  requestEncode,
  requestParse,
  terminateDecoder,
  type DecoderConnection,
} from '../decoder';
import type { QrGrid } from '../qr-grid';
import { QR_FORMAT, type ScanRef } from '../scan-url';
import type { ScanResult } from '../worker/rpc';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/** Everything the result page shows of one code. */
export interface LoadedResult extends ScanResult {
  /**
   * The code redrawn as a QR code, for scanning off this screen. `null`
   * for any other symbology, and if it couldn't be drawn.
   */
  code: QrGrid | null;
}

/**
 * The decoder worker, once its wasm module is live, for as long as the plan
 * is held. Releasing it closes the RPC and reclaims the thread.
 *
 * Held by the app root for the life of the app, so the module is warm
 * before the camera goes live and survives navigation between pages.
 */
export const $decoder = pipe([
  async () => {
    const connection = await createDecoder();
    return resource(connection, () => terminateDecoder(connection));
  },
]);

// A result is still worth showing without its picture.
const draw = async (
  connection: DecoderConnection,
  scan: ScanRef,
): Promise<QrGrid | null> => {
  if (scan.format !== QR_FORMAT) return null;

  try {
    return await requestEncode(connection, scan.text);
  } catch (error) {
    logger.error('Failed to draw a result as a QR code.', {
      error: toError(error),
    });

    return null;
  }
};

/**
 * Work out what a scan carries from its text alone, for a result reached
 * by its address and not by the camera, and redraw it as a QR code.
 * Resolves to the scan with both attached, so what's shown always
 * matches what was asked for.
 */
export const $loadResult = pipe([
  $decoder,
  (connection: DecoderConnection) =>
    async (scan: ScanRef): Promise<LoadedResult> => {
      const [payload, code] = await Promise.all([
        requestParse(connection, scan),
        draw(connection, scan),
      ]);

      return { ...scan, payload, code };
    },
]);
