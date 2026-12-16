import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import {
  createDecoder,
  requestParse,
  type DecoderConnection,
} from '../../decoder/connection';
import {
  clearHistory,
  deleteCode,
  readHistory,
  type HistoryEntry,
} from '../history-db';
import {
  $clearHistory,
  $deleteCode,
  $entryMenu,
  $entryMenuToggled,
  $history,
  type HistoryItem,
} from '../history';

// Never spawn the real `?worker` module.
vi.mock('../../decoder/connection', () => ({
  createDecoder: vi.fn(),
  terminateDecoder: vi.fn(),
  requestParse: vi.fn(),
}));
vi.mock('../history-db');

const entry = (id: number): HistoryEntry => ({
  id,
  origin: 'scanned',
  createdAt: 1_700_000_000_000 + id,
  text: `scan ${id}`,
  format: 'QR_CODE',
});

/** An entry as the list holds it, classified as plain text. */
const item = (id: number): HistoryItem => ({
  ...entry(id),
  payload: { kind: 'text' },
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(createDecoder).mockResolvedValue({} as DecoderConnection);
  vi.mocked(requestParse).mockResolvedValue({ kind: 'text' });
});

describe('$history', () => {
  it('reads what is already recorded', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(2), entry(1)]);
    await using effects = createTestController();

    const history = await effects.run($history);

    flush();
    expect(history()).toEqual([item(2), item(1)]);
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

    flush();
    expect(history()).toEqual([item(2), item(1)]);
  });
});

describe('$history classification', () => {
  it('attaches what each scan carries', async () => {
    const payload = {
      kind: 'wifi',
      ssid: 'Corner Cafe',
      hidden: false,
    } as const;
    vi.mocked(readHistory).mockResolvedValue([entry(1)]);
    vi.mocked(requestParse).mockResolvedValue(payload);
    await using effects = createTestController();

    const history = await effects.run($history);

    flush();
    expect(history()).toEqual([{ ...entry(1), payload }]);
  });

  it('keeps a scan the parser fails on, as plain text', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(1)]);
    vi.mocked(requestParse).mockRejectedValue(new Error('parser'));
    await using effects = createTestController();

    const history = await effects.run($history);

    flush();
    expect(history()).toEqual([item(1)]);
  });
});

describe('$clearHistory', () => {
  it('erases the database and empties the list', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(1)]);
    await using effects = createTestController();
    const history = await effects.run($history);
    const clear = await effects.run($clearHistory);

    await clear();

    flush();
    expect(clearHistory).toHaveBeenCalledOnce();
    expect(history()).toEqual([]);
  });

  it('leaves the list alone when the database refuses', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(1)]);
    vi.mocked(clearHistory).mockRejectedValue(new Error('blocked'));
    await using effects = createTestController();
    const history = await effects.run($history);
    const clear = await effects.run($clearHistory);

    flush();
    await expect(clear()).rejects.toThrow();

    expect(history()).toEqual([item(1)]);
  });
});

describe('$deleteCode', () => {
  it('erases one scan and drops it from the list', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(3), entry(2), entry(1)]);
    await using effects = createTestController();
    const history = await effects.run($history);
    const remove = await effects.run($deleteCode);

    await remove(2);

    flush();
    expect(deleteCode).toHaveBeenCalledExactlyOnceWith(2);
    expect(history()).toEqual([item(3), item(1)]);
  });

  it('leaves the list alone when the database refuses', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(1)]);
    vi.mocked(deleteCode).mockRejectedValue(new Error('blocked'));
    await using effects = createTestController();
    const history = await effects.run($history);
    const remove = await effects.run($deleteCode);

    flush();
    await expect(remove(1)).rejects.toThrow();

    expect(history()).toEqual([item(1)]);
  });
});

describe('$entryMenu', () => {
  it('holds the entry whose menu opened until it closes', async () => {
    await using effects = createTestController();
    const entryMenu = effects.run($entryMenu);
    const toggled = effects.run($entryMenuToggled);

    toggled(1, true);
    flush();
    expect(entryMenu()).toBe(1);

    toggled(1, false);
    flush();
    expect(entryMenu()).toBeNull();
  });

  it('ignores a close from a menu that is no longer the open one', async () => {
    await using effects = createTestController();
    const entryMenu = effects.run($entryMenu);
    const toggled = effects.run($entryMenuToggled);

    toggled(1, true);
    flush();

    // Solid applies both at once, so the close can't go by what's showing.
    toggled(2, true);
    toggled(1, false);

    flush();
    expect(entryMenu()).toBe(2);
  });
});
