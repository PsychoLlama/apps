import { type ValueOf, gather, seq, task } from '@lib/effects';
import { defineCommand, defineExtension, defineStore } from '@lib/state';
import type { Item, Member } from '@crate/beam';
import type { DeviceConnection } from '../device/connection';
import { $feedChanged, $membersChanged, $openDevice } from '../device/device';

/** What one group holds, for the group on screen. */
export interface FeedState {
  /** The group being looked at, or `null` when none is. */
  groupId: string | null;

  /**
   * Whether the database has answered for this group yet. Until it has,
   * an empty feed means "not known", not "nothing shared".
   */
  loaded: boolean;

  /** Everything shared to the group, oldest first. */
  items: Item[];

  /** The devices in the group. Empty until the database has answered. */
  members: Member[];
}

/** The feed of the group on screen. */
export const $feed = defineStore<FeedState>(() => ({
  groupId: null,
  loaded: false,
  items: [],
  members: [],
}));

/**
 * The page turned to a group, or away from all of them. Whatever the feed
 * held belonged to the last one, so it's emptied until the new one answers.
 */
export const $groupViewed = defineCommand(
  [$feed],
  ([, write]) =>
    (groupId: string | null) => {
      write((feed) => {
        if (feed.groupId === groupId) return;

        feed.groupId = groupId;
        feed.loaded = false;
        feed.items = [];
        feed.members = [];
      });
    },
);

/**
 * The database read a group's items again. Replaces the feed whole, unless
 * the page has moved on to another group since the read was asked for.
 */
const $followItems = defineExtension(
  $feedChanged,
  [$feed],
  ([, write]) =>
    (groupId, items) => {
      write((feed) => {
        if (feed.groupId !== groupId) return;

        feed.loaded = true;
        feed.items = items;
      });
    },
);

/**
 * The database listed a group's devices again. Replaces them whole, unless
 * the page has moved on to another group.
 */
const $followMembers = defineExtension(
  $membersChanged,
  [$feed],
  ([, write]) =>
    (groupId, members) => {
      write((feed) => {
        if (feed.groupId !== groupId) return;

        feed.members = members;
      });
    },
);

/** Keeps {@link $feed} up with the device, for as long as it's held. */
export const $followFeed = gather([$followItems, $followMembers]);

/** The kinds of item the app writes for itself that this build can show. */
const SYSTEM_KINDS = new Set(['welcome']);

/**
 * Whether an item has a place in the feed. One the app wrote for itself
 * has none if this build doesn't know its kind: a newer build on another
 * device wrote it, and there's nothing here to say for it.
 */
export const isShown = (item: { readonly system?: string }): boolean =>
  item.system === undefined || SYSTEM_KINDS.has(item.system);

/**
 * Where this device's unsynced items begin: the id of the oldest thing
 * it wrote that the group hasn't made final, or `null` if there's none.
 *
 * Only its own. Another device's item that isn't final yet has still
 * arrived, which is all anyone here was waiting for.
 */
export const firstPending = (
  items: readonly Item[],
  deviceId: string | null,
): string | null =>
  items.find((item) => item.author === deviceId && !item.committed)?.id ?? null;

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

/** Delete an item from a group, for every device in it. */
export const $deleteItem = seq([
  $openDevice,
  task(
    (connection: DeviceConnection) => (groupId: string, itemId: string) =>
      connection.deleteItem(groupId, itemId),
  ),
]);
