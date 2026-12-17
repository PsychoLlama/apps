import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { deleteDatabase } from '@lib/holz-idb-backend/database';
import { LOGS_DATABASE } from '@lib/observability/storage';
import {
  $closeDeletedNotice,
  $deletedNoticeOpen,
  $deleteLogs,
  $logsDeleted,
} from '../log-storage';

vi.mock('@lib/holz-idb-backend/database', () => ({
  deleteDatabase: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(deleteDatabase).mockReset();
});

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

describe('$deleteLogs', () => {
  it('deletes the logs, then shows the notice', async () => {
    vi.mocked(deleteDatabase).mockResolvedValue();
    await using effects = createTestController();
    const deleteLogs = effects.run($deleteLogs);
    const deletedNoticeOpen = effects.run($deletedNoticeOpen);

    await deleteLogs();
    flush();

    expect(deleteDatabase).toHaveBeenCalledExactlyOnceWith(LOGS_DATABASE.name);
    expect(deletedNoticeOpen()).toBe(true);
  });

  it('fails without showing the notice', async () => {
    const error = new Error('Testing failures');
    vi.mocked(deleteDatabase).mockRejectedValue(error);
    await using effects = createTestController();
    const deleteLogs = effects.run($deleteLogs);
    const deletedNoticeOpen = effects.run($deletedNoticeOpen);

    const failure = deleteLogs();

    await expect(failure).rejects.toBe(error);
    expect(deletedNoticeOpen()).toBe(false);
  });
});
