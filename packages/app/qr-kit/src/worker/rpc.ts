import {
  decode as decodeImage,
  compose as composeText,
  encode as encodeText,
  parse as parseText,
  type Content,
  type Payload,
  type Scan,
} from '@crate/qr-code';
import { assert } from '@lib/assert';
import { defineContract } from '@lib/messaging/rpc';
import type { SendOptions } from '@lib/messaging/message-port';
import { createLogger, toError } from '@lib/observability';

/**
 * A decoded barcode — the worker's output, mirrored into host state on
 * recognition. Derived from `@crate/qr-code`'s {@link Scan} so the two
 * can't drift, but picked down to its plain data fields. `Scan` itself is a
 * wasm handle (it owns `free()` and can't cross a `postMessage` boundary),
 * so it never leaves the worker; what we surface is this
 * structured-clone-safe projection.
 *
 * `payload` is what the code carries (Wi-Fi, URL, contact, …), tagged by
 * `kind`. It's plain data, so it crosses the worker boundary alongside the
 * raw `text`.
 */
export type ScanResult = Pick<Scan, 'text' | 'format' | 'payload'>;

/**
 * A generated QR code's modules. Like {@link ScanResult}, the plain-data
 * projection of a wasm handle that can't leave the worker.
 */
export interface QrGrid {
  /** Modules per side, quiet zone included. The grid is `size × size`. */
  size: number;

  /** Row-major grid, one byte per module: 1 = dark, 0 = light. */
  modules: Uint8Array;
}

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

// One canvas for the worker's lifetime, resized to each frame's dimensions.
// Built up front rather than lazily on the first frame so the context is a
// guaranteed value — no per-frame null check threaded through the decode hot
// path. A worker that can't get a 2D context can't decode at all, so we fail
// loud at load instead of folding every frame to a miss. `willReadFrequently`
// keeps the backing store in CPU memory — we read every pixel back each
// frame, so GPU upload churn is pure overhead.
const canvas = new OffscreenCanvas(1, 1);
const context = canvas.getContext('2d', { willReadFrequently: true });
assert(context, 'Decoder worker could not acquire a 2D canvas context.');

const decodeFrame = (bitmap: ImageBitmap): ScanResult | null => {
  const { width, height } = bitmap;

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  // Decode the whole frame at its native resolution — no downscale, no
  // crop. The reticle is a UI gate, not a scan region, so we hand rxing
  // everything in view at full detail.
  context.drawImage(bitmap, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  const scan = decodeImage(data, width, height);
  if (!scan) return null;

  // Project the wasm handle to its plain fields before it crosses back to
  // the main thread — `Scan` owns `free()` and can't be structured-cloned.
  // Destructuring reads every getter (`payload` lands as a plain object),
  // so the handle's wasm memory is fully consumed and can be
  // freed straight away rather than left to the finalizer.
  const { text, format, payload } = scan;
  scan.free();
  return { text, format, payload };
};

/**
 * Decode a single frame — the worker's one request handler. Resolves with a
 * {@link ScanResult} on a hit, `null` on a miss.
 *
 * No init guard: the host awaits the `ready` event before sending any frame,
 * so the module is live by the time one lands, and a frame that somehow beat
 * init would trap on its first wasm call anyway — `decode` throws straight
 * away when the module isn't instantiated. Any trap — that, a blocked canvas
 * read, a wasm panic — is caught, logged, and folded to `null` so the capture
 * loop just tries the next frame instead of wedging on a missing reply.
 *
 * The bitmap transfers in, so it's ours to release — closed on every path,
 * verdict or throw, so its backing memory isn't pinned.
 */
const decode = ({ bitmap }: { bitmap: ImageBitmap }): ScanResult | null => {
  try {
    return decodeFrame(bitmap);
  } catch (error) {
    logger.error('Failed to decode a frame.', { error: toError(error) });
    return null;
  } finally {
    bitmap.close();
  }
};

/**
 * Classify a code from its text alone — the payload a scan that read
 * `text` off a `format` code would carry. For showing a code scanned
 * earlier, where there's no frame to decode.
 *
 * Unlike a frame, a failure here isn't folded away: there's no next frame
 * to try, so it rejects and the caller decides what to show.
 */
const parse = ({ text, format }: { text: string; format: string }): Payload =>
  parseText(text, format);

/**
 * Spell the text of the QR code that carries `content`: a Wi-Fi code's
 * syntax, a contact's vCard. The first half of generating a code;
 * {@link encode} draws the result.
 *
 * Rejects when the content can't be written.
 */
const compose = ({ content }: { content: Content }): string =>
  composeText(content);

/**
 * Generate the QR code that says `text`, as its grid of modules.
 *
 * Rejects when the text can't be a QR code: it's empty, or longer than
 * the largest code holds.
 */
const encode = ({ text }: { text: string }): QrGrid => {
  const code = encodeText(text);

  // As with a scan, read the plain fields off the wasm handle, then free
  // it. `modules` is a copy, so it outlives the handle.
  const { size, modules } = code;
  code.free();
  return { size, modules };
};

/**
 * The worker's RPC implementation — the single source of truth for both the
 * handlers and the {@link DecoderApi} contract derived from them. The
 * worker entry wires this onto its RPC; the host calls it.
 *
 * Built through {@link defineContract} so the derived contract stays
 * params-only even if a handler reaches for the transport's {@link SendOptions}
 * bag — the options argument never leaks into the API.
 */
export const api = defineContract<SendOptions>()({
  requests: { decode, parse, compose, encode },
});

/**
 * The decoder worker's RPC surface — `decode`, returning a
 * {@link ScanResult} or `null` for a frame, `parse`, returning the
 * payload for a code's text, `compose`, returning the text for a code's
 * content, and `encode`, returning the QR code for a text — derived straight from the {@link api}
 * implementation so the contract can't drift from the handlers that
 * fulfill it.
 */
export type DecoderApi = typeof api;
