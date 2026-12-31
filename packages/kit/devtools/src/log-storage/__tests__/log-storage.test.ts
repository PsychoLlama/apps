import { flush } from 'solid-js';
import { deleteDatabase } from '@holz/idb-backend/database';
import { createTestController } from '@lib/effects/testing';
import { LOGS_DATABASE } from '@lib/observability/storage';
import { $deleted, $deleteLogs, $logsDeleted } from '../log-storage';

vi.mock('@holz/idb-backend/database', () => ({
  deleteDatabase: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(deleteDatabase).mockReset();
});

describe('$deleted', () => {
  it('starts out false', async () => {
    await using effects = createTestController();
    const deleted = effects.use($deleted);

    expect(deleted()).toBe(false);
  });
});

describe('$logsDeleted', () => {
  it('records the deletion', async () => {
    await using effects = createTestController();
    const logsDeleted = effects.use($logsDeleted);
    const deleted = effects.use($deleted);

    logsDeleted();
    flush();

    expect(deleted()).toBe(true);
  });
});

describe('$deleteLogs', () => {
  it('deletes the logs, then says so', async () => {
    vi.mocked(deleteDatabase).mockResolvedValue();
    await using effects = createTestController();
    const deleteLogs = effects.use($deleteLogs);
    const deleted = effects.use($deleted);

    await deleteLogs();
    flush();

    expect(deleteDatabase).toHaveBeenCalledExactlyOnceWith(LOGS_DATABASE.name);
    expect(deleted()).toBe(true);
  });

  it("doesn't claim a failed delete worked", async () => {
    const error = new Error('Testing failures');
    vi.mocked(deleteDatabase).mockRejectedValue(error);
    await using effects = createTestController();
    const deleteLogs = effects.use($deleteLogs);
    const deleted = effects.use($deleted);

    const failure = deleteLogs();

    await expect(failure).rejects.toBe(error);
    expect(deleted()).toBe(false);
  });
});
