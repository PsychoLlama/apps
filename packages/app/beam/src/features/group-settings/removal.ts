import { seq, task } from '@lib/effects';
import { defineCell, defineCommand } from '@lib/state';
import type { DeviceConnection } from '../device/connection';
import { $openDevice } from '../device/device';

/** The device someone has asked to remove and not yet confirmed, by id. */
export const $removal = defineCell<string | null>(() => null);

/** A device's removal was asked about, or the question was put away. */
export const $removalAsked = defineCommand(
  [$removal],
  ([, setRemoval]) =>
    (deviceId: string | null) => {
      setRemoval(deviceId);
    },
);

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
