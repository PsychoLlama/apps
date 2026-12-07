/**
 * Public types for `@crate/qr-code`. Mirrors the `wasm-bindgen`
 * `--target web` output (`dist/qr_code.d.ts`), but is checked in so
 * consumers type-check without first running the wasm build. Keep in
 * sync with the `#[wasm_bindgen]` surface in `src/decode.rs` and
 * `src/encode.rs`.
 */

/**
 * What a decoded code carries, as rxing's result parser classified it. A
 * discriminated union on `kind`, one member per payload shape, each with
 * the fields that shape has. Absent optional fields are omitted and lists
 * hold no empty entries.
 */
export type Payload =
  | WifiPayload
  | UrlPayload
  | EmailPayload
  | SmsPayload
  | GeoPayload
  | TelPayload
  | CalendarPayload
  | ContactPayload
  | IsbnPayload
  | VinPayload
  | ProductPayload
  | TextPayload;

/** Every {@link Payload} discriminant. */
export type PayloadKind = Payload['kind'];

/** Credentials for joining a Wi-Fi network. */
export interface WifiPayload {
  kind: 'wifi';

  /** Network name. */
  ssid: string;

  /** `WPA`, `WEP`, `nopass`, … as written in the code. */
  security?: string;

  /** Absent on open networks. */
  password?: string;

  /** Whether the network doesn't broadcast its name. */
  hidden: boolean;

  /** WPA2-Enterprise identity. */
  identity?: string;

  /** WPA2-Enterprise anonymous identity. */
  anonymousIdentity?: string;

  /** WPA2-Enterprise EAP method. */
  eapMethod?: string;

  /** WPA2-Enterprise phase 2 method. */
  phase2Method?: string;
}

/**
 * A URI. Usually a web link, but any scheme rxing recognizes, so the
 * host must vet it before navigating.
 */
export interface UrlPayload {
  kind: 'url';

  /** The URI, with a scheme added when the code omitted one. */
  url: string;

  /** A display title, from bookmark-style codes. */
  title?: string;
}

/** A draft email. */
export interface EmailPayload {
  kind: 'email';
  to: readonly string[];
  cc: readonly string[];
  bcc: readonly string[];
  subject?: string;
  body?: string;
}

/** A draft text message. */
export interface SmsPayload {
  kind: 'sms';

  /** Recipients' phone numbers. */
  numbers: readonly string[];
  subject?: string;

  /** The message text. */
  body?: string;
}

/** A geographic coordinate. */
export interface GeoPayload {
  kind: 'geo';

  /** Decimal degrees. */
  latitude: number;

  /** Decimal degrees. */
  longitude: number;

  /** Meters. */
  altitude?: number;

  /** The `geo:` URI's query string, e.g. a place name. */
  query?: string;
}

/** A phone number to dial. */
export interface TelPayload {
  kind: 'tel';
  number: string;
  title?: string;
}

/** A moment in a calendar event, as a raw epoch for `Intl` to format. */
export interface Timestamp {
  /** Epoch milliseconds, UTC. */
  epochMillis: number;

  /** Date-only: format without a clock time, in UTC. */
  allDay: boolean;
}

/** A calendar event. */
export interface CalendarPayload {
  kind: 'calendar';

  /** The event's title. */
  summary?: string;
  start?: Timestamp;
  end?: Timestamp;
  location?: string;

  /** The organizer's bare email address. */
  organizer?: string;

  /** Attendees' bare email addresses. */
  attendees: readonly string[];
  description?: string;
}

/** A contact card (vCard, MECARD, BIZCARD, …). */
export interface ContactPayload {
  kind: 'contact';
  names: readonly string[];
  nicknames: readonly string[];

  /** Job title. */
  title?: string;
  organization?: string;
  phones: readonly string[];
  emails: readonly string[];

  /** Postal addresses, each one free-form text. */
  addresses: readonly string[];
  urls: readonly string[];

  /** As written in the card, typically `YYYYMMDD`. */
  birthday?: string;
  note?: string;
}

/** A book's ISBN. */
export interface IsbnPayload {
  kind: 'isbn';
  isbn: string;
}

/** A vehicle identification number. */
export interface VinPayload {
  kind: 'vin';
  vin: string;

  /** ISO country code of the manufacturer. */
  country?: string;
  modelYear?: number;
}

/** A retail product code. */
export interface ProductPayload {
  kind: 'product';
  productId: string;
}

/**
 * Opaque text, and anything rxing couldn't classify. {@link Scan.text} is
 * the whole story.
 */
export interface TextPayload {
  kind: 'text';
}

/** A successfully decoded barcode. */
export class Scan {
  private constructor();
  free(): void;

  /** The decoded payload as text (UTF-8, charset-decoded by rxing). */
  readonly text: string;

  /** The symbology rxing matched, e.g. `"QR_CODE"`. */
  readonly format: string;

  /** The parsed payload, tagged by `kind`. */
  readonly payload: Payload;
}

/**
 * Decode the first barcode in a `width × height` canvas `ImageData.data`
 * RGBA buffer. Resolves to `undefined` when nothing decodes — the common
 * "no code in frame" case, not an error.
 *
 * The RGBA → luma conversion the readers need runs internally, so the
 * host hands over the raw frame bytes directly. Accepts `Uint8ClampedArray`
 * (the type of `ImageData.data`) as well as `Uint8Array` — the wasm glue
 * reads either byte-shaped array.
 */
export function decode(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
): Scan | undefined;

/**
 * Classify a code from its text alone, with no image to decode: the same
 * {@link Payload} {@link decode} would attach to a scan that read `text`.
 * For showing a code that was scanned earlier.
 *
 * `format` is a symbology name as {@link Scan.format} reports it. It
 * matters for product codes, where the same digits read as an ISBN only
 * under the right symbology. An unrecognized name is treated as a QR code.
 */
export function parse(text: string, format: string): Payload;

/**
 * A generated QR code as its raw module grid. Carries no pixels — just
 * which cells are dark — so the host renders the SVG with its own tokens.
 */
export class QrCode {
  private constructor();
  free(): void;

  /** Modules per side, quiet zone included. Grid is `size × size`. */
  readonly size: number;

  /** Row-major grid, one byte per module: 1 = dark, 0 = light. */
  readonly modules: Uint8Array;
}

/**
 * Encode `text` into a QR module grid. Throws on empty/too-long input —
 * unlike a decode miss, a failed encode is a real error.
 */
export function encode(text: string): QrCode;

/** Bytes or a compiled module to instantiate the wasm from. */
export type InitInput =
  RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

/**
 * Instantiate the module. With no argument the glue fetches the sibling
 * `.wasm`; pass bytes/a module/URL to control loading yourself. Must
 * resolve before calling {@link decode}.
 */
export default function init(
  module_or_path?:
    | { module_or_path: InitInput | Promise<InitInput> }
    | InitInput
    | Promise<InitInput>,
): Promise<unknown>;
