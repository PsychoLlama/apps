import { flush } from 'solid-js';
import { createTestController } from '@lib/effects-next/testing';
import {
  $closeDeletedNotice,
  $deletedNoticeOpen,
  $logsDeleted,
} from '../log-storage';

describe('$deletedNoticeOpen', () => {
  it('starts closed', async () => {
    await using effects = createTestController();
    const deletedNoticeOpen = effects.run($deletedNoticeOpen);

    expect(deletedNoticeOpen()).toBe(false);
  });
});

describe('$logsDeleted', () => {
  it('shows the notice', async () => {
    await using effects = createTestController();
    const logsDeleted = effects.run($logsDeleted);
    const deletedNoticeOpen = effects.run($deletedNoticeOpen);

    logsDeleted();
    flush();

    expect(deletedNoticeOpen()).toBe(true);
  });
});

describe('$closeDeletedNotice', () => {
  it('closes the notice', async () => {
    await using effects = createTestController();
    const logsDeleted = effects.run($logsDeleted);
    const closeNotice = effects.run($closeDeletedNotice);
    const deletedNoticeOpen = effects.run($deletedNoticeOpen);

    logsDeleted();
    closeNotice();
    flush();

    expect(deletedNoticeOpen()).toBe(false);
  });
});
