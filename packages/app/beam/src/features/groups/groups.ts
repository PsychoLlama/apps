import { seq, task } from '@lib/effects';
import { defineExtension, defineStore } from '@lib/state';
import type { Group } from '@crate/beam';
import type { DeviceConnection } from '../device/connection';
import { $groupsChanged, $openDevice } from '../device/device';

/** Longest name a group can be given. A label, not a description. */
export const GROUP_NAME_MAX_LENGTH = 60;

/** The groups this device holds, as last read from its database. */
export interface GroupsState {
  /**
   * Whether the database has answered yet. Until it has, an empty list
   * means "not known", not "none".
   */
  loaded: boolean;

  /** Every group this device holds, by name. */
  list: Group[];
}

/** The groups this device holds. */
export const $groups = defineStore<GroupsState>(() => ({
  loaded: false,
  list: [],
}));

/**
 * Keeps {@link $groups} up with the device, for as long as it's held. Each
 * listing replaces the last one whole.
 */
export const $followGroups = defineExtension(
  $groupsChanged,
  [$groups],
  ([, write]) =>
    (list) => {
      write((groups) => {
        groups.loaded = true;
        groups.list = list;
      });
    },
);

/**
 * A group name as it's stored: trimmed, or `null` if it runs too long.
 * Nothing at all is a name too: the group goes without one.
 */
export const normalizeGroupName = (name: string): string | null => {
  const trimmed = name.trim();

  return trimmed.length <= GROUP_NAME_MAX_LENGTH ? trimmed : null;
};

/** What a group someone asked for is called until they rename it. */
const NEW_GROUP_NAME = 'New group';

/**
 * A name for another group, unlike any this device already shows: `New
 * group`, then `New group (1)`, and so on.
 *
 * A device's first group goes unnamed and reads as its {@link groupLabel}.
 * Any after that was asked for, and two rows reading the same would be
 * told apart by nothing.
 *
 * Only as good as what this device holds. Two devices can still give two
 * groups one name, and either can be renamed.
 */
export const nextGroupName = (
  groups: readonly { readonly name: string }[],
): string => {
  const taken = new Set(groups.map((group) => groupLabel(group).toLowerCase()));

  for (let count = 0; ; count++) {
    const name =
      count === 0 ? NEW_GROUP_NAME : `${NEW_GROUP_NAME} (${String(count)})`;

    if (!taken.has(name.toLowerCase())) return name;
  }
};

/**
 * What to call a group on screen. Nobody is asked to name one, so most
 * have no name, and most are someone's own devices.
 */
export const groupLabel = (group: { readonly name: string }): string =>
  group.name || 'My devices';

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
