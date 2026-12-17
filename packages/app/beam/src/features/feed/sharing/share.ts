import { seq, task } from '@lib/effects';
import type { DeviceConnection } from '../../device/connection';
import { $openDevice } from '../../device/device';

/**
 * Longest note or link that can be shared, in characters. Anything bigger
 * is a file.
 */
export const ITEM_MAX_LENGTH = 4000;

/**
 * Something to share as it's stored: trimmed, or `null` if nothing is left
 * or it runs too long.
 */
export const normalizeBody = (body: string): string | null => {
  const trimmed = body.trim();

  return trimmed.length > 0 && trimmed.length <= ITEM_MAX_LENGTH
    ? trimmed
    : null;
};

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
