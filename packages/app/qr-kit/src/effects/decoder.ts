import { pipe, resource } from '@lib/effects';
import {
  createDecoder,
  requestParse,
  terminateDecoder,
  type DecoderConnection,
} from '../decoder';
import type { ScanRef } from '../scan-url';
import type { ScanResult } from '../worker/rpc';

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

/**
 * Work out what a scan carries from its text alone, for a result reached
 * by its address and not by the camera. Resolves to the scan with its
 * payload attached, so what's shown always matches what was asked for.
 */
export const $loadResult = pipe([
  $decoder,
  (connection: DecoderConnection) =>
    async (scan: ScanRef): Promise<ScanResult> => ({
      ...scan,
      payload: await requestParse(connection, scan),
    }),
]);
