import { type ValueOf, gather, seq, task } from '@lib/effects-next';
import type { DeviceConnection } from '../platform/device';
import { openFileTab } from '../platform/open-file';
import { saveFile } from '../platform/save-file';
import {
  $groupViewed,
  $previewDropped,
  $previewLoaded,
  $previews,
  FILE_NAME_MAX_LENGTH,
  normalizeBody,
  openableType,
} from '../state';
import { $openDevice } from './device';

/**
 * Found a group called `name` with this device as its only member, then
 * hand its id to `founded`. Nobody is asked for a name: a device's first
 * group goes without one, any after it is given one to tell it apart,
 * and either can be renamed whenever someone cares to.
 */
export const $createGroup = seq([
  $openDevice,
  task(
    (connection: DeviceConnection) =>
      async (
        name: string,
        founded: (groupId: string) => void,
      ): Promise<void> => {
        founded(await connection.createGroup(name));
      },
  ),
]);

const viewGroupInputs = gather([$openDevice, $groupViewed]);

/**
 * Turn the feed to a group, or away from all of them. The feed empties at
 * once and fills when the database answers.
 */
export const $viewGroup = seq([
  viewGroupInputs,
  task(
    ([connection, groupViewed]: ValueOf<typeof viewGroupInputs>) =>
      (groupId: string | null) => {
        groupViewed(groupId);
        connection.watch(groupId);
      },
  ),
]);

/**
 * Share a note or a link to a group. Resolves `true` once it's written
 * here, `false` if there was nothing worth sharing.
 */
export const $shareItem = seq([
  $openDevice,
  task(
    (connection: DeviceConnection) =>
      async (groupId: string, body: string): Promise<boolean> => {
        const normalized = normalizeBody(body);
        if (!normalized) return false;

        await connection.addItem(groupId, normalized);
        return true;
      },
  ),
]);

/** Delete an item from a group, for every device in it. */
export const $deleteItem = seq([
  $openDevice,
  task(
    (connection: DeviceConnection) => (groupId: string, itemId: string) =>
      connection.deleteItem(groupId, itemId),
  ),
]);

/**
 * Share files to a group, one after another, in the order given. Resolves
 * once they're all written here.
 */
export const $shareFiles = seq([
  $openDevice,
  task(
    (connection: DeviceConnection) =>
      async (groupId: string, files: readonly File[]): Promise<void> => {
        for (const file of files) {
          await connection.addFile(groupId, file);
        }
      },
  ),
]);

/**
 * Save a file from a group to this device's downloads, under the name it
 * was shared with.
 */
export const $saveFile = seq([
  $openDevice,
  task(
    (connection: DeviceConnection) =>
      async (
        groupId: string,
        itemId: string,
        file: { name: string; size: number },
      ): Promise<void> => {
        const bytes = await connection.readFile(groupId, itemId, file.size);
        saveFile(bytes, file.name.slice(0, FILE_NAME_MAX_LENGTH) || 'file');
      },
  ),
]);

/**
 * Open a file from a group in a tab of its own, or save it if it isn't
 * one of the few types {@link openableType} says are safe to show.
 *
 * The tab is opened first and filled once the file is read: a browser
 * only opens one while the click that asked is fresh. If it won't open
 * one at all, the file is saved.
 */
export const $openFile = seq([
  $openDevice,
  task(
    (connection: DeviceConnection) =>
      async (
        groupId: string,
        itemId: string,
        file: { name: string; size: number; type: string },
      ): Promise<void> => {
        const type = openableType(file);
        const tab = type === null ? null : openFileTab();

        try {
          const bytes = await connection.readFile(groupId, itemId, file.size);

          if (tab && type !== null) tab.show(new Blob([bytes], { type }));
          else
            saveFile(bytes, file.name.slice(0, FILE_NAME_MAX_LENGTH) || 'file');
        } catch (error) {
          tab?.close();
          throw error;
        }
      },
  ),
]);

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
