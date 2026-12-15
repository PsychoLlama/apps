import { defineCommand, defineStore } from '@lib/state-next';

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
