/**
 * The contract between the page and an engine: the local program that
 * serves a document, usually an editor plugin.
 *
 * An engine listens on loopback and opens the page with an
 * {@link EngineAddress} in the fragment. The page connects back to
 * {@link eventsUrl} and reads a stream of server-sent events, each with a
 * JSON body. The engine must allow the page's origin through CORS, and
 * reject any request without the token.
 *
 * @module
 */

/** A document as it stands in the editor, saved or not. */
export interface SourceDocument {
  /** What to call it, usually the file's name. */
  name: string;

  /** Its full Markdown source. */
  text: string;
}

/** Every event an engine can send, with the body each carries. */
export interface EngineEvents {
  /** The document's contents. Sent on connecting, and on every change. */
  document: SourceDocument;

  /** The editor is done with the preview. The page closes itself. */
  close: Record<never, never>;
}

/** One event from an engine, decoded. */
export type EngineEvent = {
  [Type in keyof EngineEvents]: { type: Type; data: EngineEvents[Type] };
}[keyof EngineEvents];

/** Where to find an engine, and the secret that lets the page in. */
export interface EngineAddress {
  /** The port it listens on. The host is always loopback. */
  port: number;

  /** Proves the page was opened by the engine. Must be unguessable. */
  token: string;
}

/** Raised when an engine sends something outside the contract. */
export class ProtocolError extends Error {
  override name = 'ProtocolError';
}

/** The path an engine serves events from. Versions the whole contract. */
const EVENTS_PATH = '/v1/events';

/** The URL of an engine's event stream. */
export const eventsUrl = ({ port, token }: EngineAddress): string =>
  `http://127.0.0.1:${port}${EVENTS_PATH}?${new URLSearchParams({ token }).toString()}`;

/**
 * Read an address from a URL fragment, `#port=<port>&token=<token>`. `null`
 * if it doesn't hold one. A fragment never leaves the browser, so the token
 * isn't sent to whoever hosts the page.
 */
export const readAddress = (hash: string): EngineAddress | null => {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const port = params.get('port') ?? '';
  const token = params.get('token');
  if (!token || !/^\d{1,5}$/.test(port)) return null;

  const number = Number(port);
  return number > 0 && number <= 65_535 ? { port: number, token } : null;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const decoders: {
  [Type in keyof EngineEvents]: (body: unknown) => EngineEvents[Type];
} = {
  document: (body) => {
    if (
      !isRecord(body) ||
      typeof body.name !== 'string' ||
      typeof body.text !== 'string'
    ) {
      throw new ProtocolError('Expected a document with a name and text.');
    }

    return { name: body.name, text: body.text };
  },
  close: () => ({}),
};

/** The type of every event in the contract. */
export const EVENT_TYPES = Object.keys(decoders) as (keyof EngineEvents)[];

/** Decode an event's body. Throws a {@link ProtocolError} if it's malformed. */
export const decodeEvent = (
  type: keyof EngineEvents,
  body: string,
): EngineEvent => {
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch (cause) {
    throw new ProtocolError('Expected a JSON body.', { cause });
  }

  // The decoder for a type returns that type's data.
  return { type, data: decoders[type](json) } as EngineEvent;
};
