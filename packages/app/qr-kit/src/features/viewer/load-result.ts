import { gather, seq, task, type ValueOf } from '@lib/effects-next';
import { defineCell, defineCommand } from '@lib/state-next';
import { createLogger, toError } from '@lib/observability';
import type { QrGrid, ScanResult } from '../../decoder-worker/rpc';
import {
  requestEncode,
  requestParse,
  type DecoderConnection,
} from '../decoder/connection';
import { $decoder } from '../decoder/decoder';
import { QR_FORMAT, type ScanRef } from './address';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/** Everything the result page shows of one code. */
interface LoadedResult extends ScanResult {
  /**
   * The code redrawn as a QR code, for scanning off this screen. `null`
   * for any other symbology, and if it couldn't be drawn.
   */
  code: QrGrid | null;
}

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

/** The result loaded last, or `null` before the first. */
export const $loadedResult = defineCell<LoadedResult | null>(() => null);

const $resultLoaded = defineCommand(
  [$loadedResult],
  ([, setLoaded]) =>
    (result: LoadedResult) => {
      setLoaded(result);
    },
);

const inputs = gather([$decoder, $resultLoaded]);

/**
 * Work out what a scan carries from its text alone, for a result reached
 * by its address and not by the camera, and redraw it as a QR code.
 * Resolves to the scan with both attached, so what's shown always
 * matches what was asked for.
 */
export const $loadResult = seq([
  inputs,
  task(
    ([connection, resultLoaded]: ValueOf<typeof inputs>) =>
      async (scan: ScanRef): Promise<LoadedResult> => {
        const [payload, code] = await Promise.all([
          requestParse(connection, scan),
          draw(connection, scan),
        ]);

        const result = { ...scan, payload, code };
        resultLoaded(result);
        return result;
      },
  ),
]);
