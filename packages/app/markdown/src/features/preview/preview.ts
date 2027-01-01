import { gather, seq, task, withTeardown, type ValueOf } from '@lib/effects';
import { defineCell, defineCommand } from '@lib/state';
import { openEventStream, type StreamFailure } from '../engine/event-stream';
import { readAddress, type SourceDocument } from '../engine/protocol';
import { throttleToFrame } from './frame-throttle';

/** Why there's nothing to preview. */
export type PreviewFailure = StreamFailure | 'no-address';

/**
 * Where the preview stands.
 *
 * - `connecting`: waiting on the engine, or on the user to allow access.
 * - `live`: showing a document. `connected` turns false if the engine
 *   drops, and the last version stays up.
 * - `failed`: there's no document to show.
 * - `ended`: the editor is done with the preview.
 */
export type Preview =
  | { status: 'connecting' }
  | { status: 'live'; document: SourceDocument; connected: boolean }
  | { status: 'failed'; failure: PreviewFailure }
  | { status: 'ended' };

/** The preview this page was opened for. */
export const $preview = defineCell((): Preview => ({ status: 'connecting' }));

/** The engine sent the document, for the first time or after a change. */
export const $documentReceived = defineCommand(
  [$preview],
  ([, write]) =>
    (document: SourceDocument) => {
      write({ status: 'live', document, connected: true });
    },
);

/** The engine couldn't be reached or understood. */
export const $previewFailed = defineCommand(
  [$preview],
  ([, write]) =>
    (failure: PreviewFailure) => {
      write((preview) =>
        preview.status === 'live'
          ? { ...preview, connected: false }
          : { status: 'failed', failure },
      );
    },
);

/** The editor is done with the preview. */
export const $previewEnded = defineCommand([$preview], ([, write]) => () => {
  write({ status: 'ended' });
});

const outcomes = gather([$documentReceived, $previewFailed, $previewEnded]);

/**
 * Follows the engine named in the page's address for as long as the plan
 * is held, and closes the tab when the engine says it's done. Client-only.
 */
export const $previewSession = seq([
  outcomes,
  task(([received, failed, ended]: ValueOf<typeof outcomes>) => {
    const address = readAddress(window.location.hash);
    if (!address) {
      failed('no-address');
      return withTeardown(undefined, () => {});
    }

    // A large document can take longer to render than the next edit takes
    // to arrive.
    const documents = throttleToFrame(received);

    const disconnect = openEventStream(address, {
      onFailure: (failure) => {
        // It arrived first, and would otherwise read as a reconnection.
        documents.flush();
        failed(failure);
      },
      onEvent: (event) => {
        switch (event.type) {
          case 'document':
            documents.push(event.data);
            break;
          case 'close':
            disconnect();
            documents.cancel();
            ended();

            // Browsers only allow this while the tab has a single history
            // entry. If it's refused, the page says the preview ended.
            window.close();
            break;
        }
      },
    });

    return withTeardown(undefined, () => {
      disconnect();
      documents.cancel();
    });
  }),
]);
