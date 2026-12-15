import { seq, task } from '@lib/effects-next';
import type { DeviceConnection } from '../platform/device';
import { normalizeDeviceName, normalizeGroupName } from '../state';
import { $openDevice } from './device';

/**
 * Call this device something else, in every group it's in. Resolves
 * `false` if the name wasn't one.
 */
export const $renameDevice = seq([
  $openDevice,
  task(
    (connection: DeviceConnection) =>
      async (name: string): Promise<boolean> => {
        const normalized = normalizeDeviceName(name);
        if (normalized === null) return false;

        await connection.renameDevice(normalized);
        return true;
      },
  ),
]);

/**
 * Call a group something else, for every device in it. Resolves `false`
 * if the name wasn't one.
 */
export const $renameGroup = seq([
  $openDevice,
  task(
    (connection: DeviceConnection) =>
      async (groupId: string, name: string): Promise<boolean> => {
        const normalized = normalizeGroupName(name);
        if (!normalized) return false;

        await connection.renameGroup(groupId, normalized);
        return true;
      },
  ),
]);

/**
 * Ask a group to remove a device. It goes when the group agrees, which
 * takes most of its devices being reachable.
 */
export const $removeDevice = seq([
  $openDevice,
  task(
    (connection: DeviceConnection) => (groupId: string, deviceId: string) =>
      connection.removeDevice(groupId, deviceId),
  ),
]);

/** Be done with a group, then call `left` once that's under way. */
export const $leaveGroup = seq([
  $openDevice,
  task(
    (connection: DeviceConnection) =>
      async (groupId: string, left: () => void): Promise<void> => {
        await connection.leaveGroup(groupId);
        left();
      },
  ),
]);

/**
 * Start a group over with only this device in it, then hand the new
 * group's id to `replaced`.
 */
export const $replaceGroup = seq([
  $openDevice,
  task(
    (connection: DeviceConnection) =>
      async (
        groupId: string,
        replaced: (successor: string) => void,
      ): Promise<void> => {
        replaced(await connection.replaceGroup(groupId));
      },
  ),
]);
