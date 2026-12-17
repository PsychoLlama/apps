import { seq, task } from '@lib/effects';
import type { DeviceConnection } from '../../device/connection';
import { $openDevice } from '../../device/device';
import { openFileTab } from './open-file';
import { saveFile } from './save-file';

/**
 * The most of a shared file's name that's used to save it. The name is
 * another device's word, and a file system has a limit of its own.
 */
export const FILE_NAME_MAX_LENGTH = 200;

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

/** A byte count as people read one: `0 B`, `512 B`, `1.4 MB`. */
export const formatBytes = (bytes: number): string => {
  let value = Math.max(0, bytes);
  let unit = 0;
  while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }

  // Whole bytes, and whole numbers once there are three digits of them.
  const digits = unit === 0 || value >= 100 ? 0 : 1;
  return `${value.toFixed(digits)} ${BYTE_UNITS[unit] ?? 'B'}`;
};

/**
 * Image types shown inline. Formats a browser decodes as pixels and
 * nothing else: SVG is a document, and stays a file.
 */
const PREVIEWED = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/avif',
]);

/**
 * Types a click opens in a tab of its own, and the type the browser is
 * told each is. Everything else is saved instead.
 *
 * An allowlist, and a short one, because an opened file is shown from
 * this app's origin. A type that can carry a script (HTML, SVG, XML)
 * would run it with the run of everything this device holds. These are
 * formats a browser draws or plays and does nothing else with.
 */
const OPENED = new Map([
  ...[...PREVIEWED].map((type) => [type, type] as const),
  ['application/pdf', 'application/pdf'],

  // Said outright, so nothing is left for the browser to guess at.
  ['text/plain', 'text/plain;charset=utf-8'],
  ['video/mp4', 'video/mp4'],
  ['video/webm', 'video/webm'],
  ['audio/mpeg', 'audio/mpeg'],
  ['audio/mp4', 'audio/mp4'],
  ['audio/ogg', 'audio/ogg'],
  ['audio/wav', 'audio/wav'],
  ['audio/webm', 'audio/webm'],
]);

/**
 * The type to open a file as, or `null` if it's one to save and never
 * open. The file's own type is another device's word: it picks from the
 * list and is never passed on, parameters and all, to the browser.
 */
export const openableType = (file: { readonly type: string }): string | null =>
  OPENED.get(file.type.split(';')[0]?.trim().toLowerCase() ?? '') ?? null;

/** The largest image read back in to show, in bytes. */
const PREVIEW_MAX_BYTES = 20 * 1024 * 1024;

/**
 * Whether a file is shown as a picture where it sits in the feed. Its
 * type is another device's word, so it's matched against a short list
 * and never trusted further than choosing how to draw.
 */
export const isPreviewable = (file: {
  readonly type: string;
  readonly size: number;
}): boolean => PREVIEWED.has(file.type) && file.size <= PREVIEW_MAX_BYTES;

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
