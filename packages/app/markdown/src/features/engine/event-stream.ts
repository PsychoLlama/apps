import { createLogger, toError } from '@lib/observability';
import {
  decodeEvent,
  EVENT_TYPES,
  eventsUrl,
  type EngineAddress,
  type EngineEvent,
} from './protocol';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * Why there's no stream.
 *
 * - `unreachable`: nothing answered. The browser keeps trying.
 * - `blocked`: the user or the browser denied access to local programs.
 * - `refused`: something answered, but not with a stream we can read.
 * - `malformed`: the engine broke the protocol.
 */
export type StreamFailure = 'unreachable' | 'blocked' | 'refused' | 'malformed';

/** What to do with what comes off the stream. */
export interface StreamHandlers {
  /** The engine sent an event. */
  onEvent: (event: EngineEvent) => void;

  /** The stream broke. Events may still follow if it was `unreachable`. */
  onFailure: (failure: StreamFailure) => void;
}

/**
 * Connect to an engine. Returns a function that disconnects.
 *
 * The only code that touches the network. Everything past it deals in
 * decoded {@link EngineEvent}s.
 */
export const openEventStream = (
  address: EngineAddress,
  handlers: StreamHandlers,
): (() => void) => {
  const source = new EventSource(eventsUrl(address));
  let closed = false;

  const close = () => {
    closed = true;
    source.close();
  };

  for (const type of EVENT_TYPES) {
    source.addEventListener(type, (message: MessageEvent<string>) => {
      if (closed) return;

      let event: EngineEvent;
      try {
        event = decodeEvent(type, message.data);
      } catch (error) {
        logger.error('The engine sent a malformed event.', {
          type,
          error: toError(error),
        });
        close();
        handlers.onFailure('malformed');
        return;
      }

      handlers.onEvent(event);
    });
  }

  source.addEventListener('error', () => {
    // The event doesn't say what went wrong. The ready state says whether
    // the browser will try again.
    const failure =
      source.readyState === EventSource.CLOSED ? 'refused' : 'unreachable';

    void isBlocked().then((blocked) => {
      // It may have reconnected while we asked.
      if (closed || source.readyState === EventSource.OPEN) return;
      handlers.onFailure(blocked ? 'blocked' : failure);
    });
  });

  return close;
};

/**
 * Whether the browser denies this site access to programs on the same
 * device. Browsers without the permission reject its name.
 */
const isBlocked = async (): Promise<boolean> => {
  try {
    const { state } = await navigator.permissions.query({
      // Too new for TypeScript's list.
      name: 'loopback-network' as PermissionName,
    });
    return state === 'denied';
  } catch {
    return false;
  }
};
