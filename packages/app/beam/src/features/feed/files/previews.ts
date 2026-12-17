import { type ValueOf, gather, seq, task } from '@lib/effects';
import { defineCommand, defineStore } from '@lib/state';
import { $openDevice } from '../../device/device';

/**
 * The pictures read back out of a group to show in the feed: an object
 * URL for each, by the id of the item that carries it.
 */
export const $previews = defineStore<Record<string, string>>(() => ({}));

/** An item's picture was read, and `url` shows it. */
export const $previewLoaded = defineCommand(
  [$previews],
  ([, write]) =>
    (itemId: string, url: string) => {
      write((previews) => {
        previews[itemId] = url;
      });
    },
);

/** An item's picture is no longer shown anywhere. */
export const $previewDropped = defineCommand(
  [$previews],
  ([, write]) =>
    (itemId: string) => {
      write((previews) => {
        delete previews[itemId];
      });
    },
);

const previewFileInputs = gather([$openDevice, $previewLoaded]);

/**
 * Read an image back out of a group to show it, as an object URL kept
 * in {@link $previews}. Whoever asks says when it's done with, through
 * {@link $forgetPreview}.
 *
 * Only for a file {@link isPreviewable} says is a picture: the bytes are
 * handed to the browser under the type the file claims.
 */
export const $previewFile = seq([
  previewFileInputs,
  task(
    ([connection, previewLoaded]: ValueOf<typeof previewFileInputs>) =>
      async (
        groupId: string,
        itemId: string,
        file: { size: number; type: string },
      ): Promise<void> => {
        const bytes = await connection.readFile(groupId, itemId, file.size);
        const url = URL.createObjectURL(new Blob([bytes], { type: file.type }));

        previewLoaded(itemId, url);
      },
  ),
]);

const forgetPreviewInputs = gather([$previews, $previewDropped]);

/** Be done with an item's picture, giving back what the browser held. */
export const $forgetPreview = seq([
  forgetPreviewInputs,
  task(
    ([previews, previewDropped]: ValueOf<typeof forgetPreviewInputs>) =>
      (itemId: string) => {
        const url = previews[itemId];
        if (url === undefined) return;

        URL.revokeObjectURL(url);
        previewDropped(itemId);
      },
  ),
]);
