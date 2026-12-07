import { createTestController } from '@lib/effects/testing';
import {
  clearHistory,
  readHistory,
  type HistoryEntry,
} from '../../platform/history-db';
import { $clearHistory, $history } from '../history';

vi.mock('../../platform/history-db');

const entry = (id: number): HistoryEntry => ({
  id,
  scannedAt: 1_700_000_000_000 + id,
  text: `scan ${id}`,
  format: 'QR_CODE',
});

beforeEach(() => {
  vi.resetAllMocks();
});

describe('$history', () => {
  it('reads what is already recorded', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(2), entry(1)]);
    await using effects = createTestController();

    const history = await effects.run($history);

    expect(history()).toEqual([entry(2), entry(1)]);
  });

  it('reads again on the next hold', async () => {
    vi.mocked(readHistory).mockResolvedValueOnce([entry(1)]);
    {
      await using effects = createTestController();
      await effects.run($history);
    }

    vi.mocked(readHistory).mockResolvedValueOnce([entry(2), entry(1)]);
    await using effects = createTestController();
    const history = await effects.run($history);

    expect(history()).toEqual([entry(2), entry(1)]);
  });
});

describe('$clearHistory', () => {
  it('erases the database and empties the list', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(1)]);
    await using effects = createTestController();
    const history = await effects.run($history);
    const clear = await effects.run($clearHistory);

    await clear();

    expect(clearHistory).toHaveBeenCalledOnce();
    expect(history()).toEqual([]);
  });

  it('leaves the list alone when the database refuses', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(1)]);
    vi.mocked(clearHistory).mockRejectedValue(new Error('blocked'));
    await using effects = createTestController();
    const history = await effects.run($history);
    const clear = await effects.run($clearHistory);

    await expect(clear()).rejects.toThrow();

    expect(history()).toEqual([entry(1)]);
  });
});
