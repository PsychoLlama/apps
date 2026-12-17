/** Unit tests for the feed of the group on screen. */

import type { Item } from '@crate/beam';
import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { $feedChanged, $membersChanged } from '../../device/device';
import {
  $feed,
  $followFeed,
  $groupViewed,
  firstPending,
  isShown,
} from '../feed';

const GROUP = 'aaaa';
const OTHER = 'bbbb';

const item = (id: string, body: string): Item => ({
  id,
  body,
  author: 'author',
  createdAt: 0,
  committed: true,
});

describe('$feed', () => {
  it('starts out looking at nothing', async () => {
    await using effects = createTestController();
    const feed = effects.run($feed);

    expect(feed).toEqual({
      groupId: null,
      loaded: false,
      items: [],
      members: [],
    });
  });
});

describe('$groupViewed', () => {
  it('turns to a group, unanswered', async () => {
    await using effects = createTestController();
    const feed = effects.run($feed);
    const groupViewed = effects.run($groupViewed);

    groupViewed(GROUP);

    flush();
    expect(feed).toEqual({
      groupId: GROUP,
      loaded: false,
      items: [],
      members: [],
    });
  });

  it('empties the feed when the group changes', async () => {
    await using effects = createTestController();
    const feed = effects.run($feed);
    const groupViewed = effects.run($groupViewed);
    effects.run($followFeed);
    const feedChanged = effects.run($feedChanged);

    groupViewed(GROUP);
    feedChanged(GROUP, [item('1', 'hello')]);
    groupViewed(OTHER);

    flush();
    expect(feed).toEqual({
      groupId: OTHER,
      loaded: false,
      items: [],
      members: [],
    });
  });

  it('keeps the feed when asked for the group it already shows', async () => {
    await using effects = createTestController();
    const feed = effects.run($feed);
    const groupViewed = effects.run($groupViewed);
    effects.run($followFeed);
    const feedChanged = effects.run($feedChanged);

    groupViewed(GROUP);
    feedChanged(GROUP, [item('1', 'hello')]);
    groupViewed(GROUP);

    flush();
    expect(feed.loaded).toBe(true);
    expect(feed.items).toHaveLength(1);
  });
});

describe('$followFeed, on new items', () => {
  it('replaces the items of the group on screen', async () => {
    await using effects = createTestController();
    const feed = effects.run($feed);
    const groupViewed = effects.run($groupViewed);
    effects.run($followFeed);
    const feedChanged = effects.run($feedChanged);

    groupViewed(GROUP);
    feedChanged(GROUP, [item('1', 'first')]);
    feedChanged(GROUP, [item('2', 'second')]);

    flush();
    expect(feed.loaded).toBe(true);
    expect(feed.items.map((it) => it.body)).toEqual(['second']);
  });

  it('ignores an answer for a group the page has left', async () => {
    await using effects = createTestController();
    const feed = effects.run($feed);
    const groupViewed = effects.run($groupViewed);
    effects.run($followFeed);
    const feedChanged = effects.run($feedChanged);

    groupViewed(OTHER);
    feedChanged(GROUP, [item('1', 'stale')]);

    flush();
    expect(feed).toEqual({
      groupId: OTHER,
      loaded: false,
      items: [],
      members: [],
    });
  });
});

describe('firstPending', () => {
  const written = (id: string, author: string, committed: boolean): Item => ({
    ...item(id, id),
    author,
    committed,
  });

  it('finds the oldest thing this device wrote that is not final', () => {
    const items = [
      written('a', 'me', true),
      written('b', 'me', false),
      written('c', 'me', false),
    ];

    flush();
    expect(firstPending(items, 'me')).toBe('b');
  });

  it('passes over what another device has yet to make final', () => {
    expect(firstPending([written('a', 'them', false)], 'me')).toBeNull();
  });

  it('finds nothing when everything is final, or the device is unknown', () => {
    expect(firstPending([written('a', 'me', true)], 'me')).toBeNull();
    expect(firstPending([written('a', 'me', false)], null)).toBeNull();
  });
});

describe('isShown', () => {
  it('shows what was shared, and the kinds of its own this build knows', () => {
    expect(isShown({})).toBe(true);
    expect(isShown({ system: 'welcome' })).toBe(true);
  });

  it('leaves out a kind from a build newer than this one', () => {
    expect(isShown({ system: 'from-the-future' })).toBe(false);
  });
});

describe('$followFeed, on new members', () => {
  const laptop = { id: 'a1', name: 'Laptop', me: true, online: true };

  it('replaces the devices of the group on screen', async () => {
    await using effects = createTestController();
    const feed = effects.run($feed);
    const groupViewed = effects.run($groupViewed);
    effects.run($followFeed);
    const membersChanged = effects.run($membersChanged);

    groupViewed(GROUP);
    membersChanged(GROUP, [laptop]);

    flush();
    expect(feed.members).toEqual([laptop]);
  });

  it('ignores an answer for a group the page has left', async () => {
    await using effects = createTestController();
    const feed = effects.run($feed);
    const groupViewed = effects.run($groupViewed);
    effects.run($followFeed);
    const membersChanged = effects.run($membersChanged);

    groupViewed(GROUP);
    membersChanged(GROUP, [laptop]);
    groupViewed(OTHER);
    membersChanged(GROUP, [laptop]);

    flush();
    expect(feed.members).toEqual([]);
  });
});
