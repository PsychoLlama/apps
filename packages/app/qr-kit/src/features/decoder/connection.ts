import { RPC, type RpcMessage } from '@lib/messaging/rpc';
import {
  MessagePortTransport,
  type SendOptions,
} from '@lib/messaging/message-port';
import DecoderWorker from '../../decoder-worker/index?worker';
import type { Content, Payload } from '@crate/qr-code';
import type { ScanRef } from '../viewer/address';
import type { DecoderApi, QrGrid, ScanResult } from '../../decoder-worker/rpc';
import { createHostHandlers, type HostApi } from './host-api';

/**
 * The main thread's end of the decoder RPC. `SendOptions` lets a frame ride
 * across by transfer (zero-copy) rather than by structured clone.
 */
export type DecoderRpc = RPC<HostApi, DecoderApi, SendOptions>;

/**
 * A live decoder: the worker plus the {@link DecoderRpc} bound to it. Held
 * together because teardown needs both — `rpc.close()` rejects in-flight
 * requests, then `worker.terminate()` reclaims the thread.
 */
export interface DecoderConnection {
  worker: Worker;
  rpc: DecoderRpc;
}

/**
 * Spawn the decoder worker and resolve once its wasm module is live. The
 * worker eagerly initializes on load and fires a one-shot `ready` event; we
 * await that so a caller never hands it a frame before it can decode.
 */
export const createDecoder = async (): Promise<DecoderConnection> => {
  const worker = new DecoderWorker({ name: 'QR Decoder' });

  // Resolve once the worker's `ready` event lands. The handler stays
  // registered on the RPC afterwards, but a repeat `ready` only re-resolves
  // an already-settled promise — a harmless no-op.
  let markReady!: () => void;
  const ready = new Promise<void>((resolve) => {
    markReady = resolve;
  });

  const rpc: DecoderRpc = RPC.from<HostApi, DecoderApi, SendOptions>(
    new MessagePortTransport<RpcMessage, RpcMessage>(worker),
    createHostHandlers(markReady),
  );

  await ready;

  return { worker, rpc };
};

/**
 * Tear down a decoder connection: close the RPC first so any frame still in
 * flight rejects (and the capture loop drops it), then reclaim the thread.
 */
export const terminateDecoder = (connection: DecoderConnection): void => {
  connection.rpc.close();
  connection.worker.terminate();
};

/**
 * Send a frame to the worker and await its verdict — a {@link ScanResult}
 * on a hit, `null` on a miss. The bitmap transfers across, so it's gone
 * from this thread once posted.
 *
 * The RPC correlates each request to its own response by id, so replies
 * can't cross even when the worker is shared across camera sessions and
 * several frames are in flight at once — no per-request ports, no manual
 * bookkeeping.
 */
export const requestDecode = (
  connection: DecoderConnection,
  bitmap: ImageBitmap,
): Promise<ScanResult | null> =>
  connection.rpc.request('decode', { bitmap }, { transfer: [bitmap] });

/**
 * Ask the worker what a code's text carries, with no frame to decode.
 * Rejects if the parser fails.
 */
export const requestParse = (
  connection: DecoderConnection,
  scan: ScanRef,
): Promise<Payload> =>
  connection.rpc.request('parse', { text: scan.text, format: scan.format });

/**
 * Ask the worker to spell the text of the code that carries `content`.
 * Rejects when the content can't be written.
 */
export const requestCompose = (
  connection: DecoderConnection,
  content: Content,
): Promise<string> => connection.rpc.request('compose', { content });

/**
 * Ask the worker for the QR code that says `text`. Rejects when the text
 * is empty or too long for a code to hold.
 */
export const requestEncode = (
  connection: DecoderConnection,
  text: string,
): Promise<QrGrid> => connection.rpc.request('encode', { text });
