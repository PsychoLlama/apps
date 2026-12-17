import { type ValueOf, gather, seq, task, withTeardown } from '@lib/effects';
import { connectDevice } from '../platform/device';
import {
  $deviceFailed,
  $deviceHeldElsewhere,
  $deviceOpened,
  $feedChanged,
  $groupsChanged,
  $membersChanged,
  $relayChanged,
} from '../state';

const openDeviceInputs = gather([
  $deviceOpened,
  $deviceHeldElsewhere,
  $deviceFailed,
  $relayChanged,
  $groupsChanged,
  $feedChanged,
  $membersChanged,
]);

/**
 * This device, open for as long as the plan is held: the worker, the
 * database in it, and its place on the network. What happens to it lands on
 * `$device`. What it holds is announced, for whoever follows it.
 *
 * Releasing it closes the device and ends the worker.
 *
 * Client-only, so the page holds it from mount.
 */
export const $openDevice = seq([
  openDeviceInputs,
  task(
    ([
      opened,
      heldElsewhere,
      failed,
      relayChanged,
      groupsChanged,
      feedChanged,
      membersChanged,
    ]: ValueOf<typeof openDeviceInputs>) => {
      const connection = connectDevice({
        opened: ({ deviceId }) => opened(deviceId),
        heldElsewhere: () => heldElsewhere(),
        openFailed: () => failed(),
        relayChanged: ({ homeRelay }) => relayChanged(homeRelay),
        groupsChanged: ({ groups }) => groupsChanged(groups),
        feedChanged: ({ groupId, items }) => feedChanged(groupId, items),
        membersChanged: ({ groupId, members }) =>
          membersChanged(groupId, members),
      });

      return withTeardown(connection, () => connection.release());
    },
  ),
]);
