import { flush } from 'solid-js';
import { task } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import { createFakeDecoder } from '../../decoder/__tests__/fake-decoder';
import { $decoder } from '../../decoder/decoder';
import {
  clearHistory,
  deleteCode,
  readHistory,
  recordCode,
  type HistoryEntry,
} from '../history-db';
import {
  $clearHistory,
  $deleteCode,
  $entryMenu,
  $entryMenuToggled,
  $history,
  $recordCode,
  type HistoryItem,
} from '../history';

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

const decoder = createFakeDecoder();

/** A controller whose decoder is a fake. */
const createEffects = () => {
  const effects = createTestController();
  effects.replace(
    $decoder,
    task(async () => decoder.connection),
  );

  return effects;
};

beforeEach(() => {
  vi.resetAllMocks();
  decoder.parse.mockReturnValue({ kind: 'text' });
});

describe('$history', () => {
  it('reads what is already recorded', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(2), entry(1)]);
    await using effects = createEffects();

    const history = await effects.use($history);

    flush();
    expect(history()).toEqual([item(2), item(1)]);
  });

  it('reads again on the next hold', async () => {
    vi.mocked(readHistory).mockResolvedValueOnce([entry(1)]);
    {
      await using effects = createEffects();
      await effects.use($history);
    }

    vi.mocked(readHistory).mockResolvedValueOnce([entry(2), entry(1)]);
    await using effects = createEffects();
    const history = await effects.use($history);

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
    decoder.parse.mockReturnValue(payload);
    await using effects = createEffects();

    const history = await effects.use($history);

    flush();
    expect(history()).toEqual([{ ...entry(1), payload }]);
  });

  it('keeps a scan the parser fails on, as plain text', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(1)]);
    decoder.parse.mockImplementation(() => {
      throw new Error('parser');
    });
    await using effects = createEffects();

    const history = await effects.use($history);

    flush();
    expect(history()).toEqual([item(1)]);
  });
});

describe('$recordCode', () => {
  const code = {
    origin: 'scanned',
    text: 'https://example.com',
    format: 'QR_CODE',
  } as const;

  it('stamps the code with the current time', async () => {
    vi.useFakeTimers({ now: 1_700_000_000_000 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    await using effects = createEffects();
    const record = effects.use($recordCode);

    await record(code);

    expect(recordCode).toHaveBeenCalledExactlyOnceWith({
      ...code,
      createdAt: 1_700_000_000_000,
    });
  });

  it('never rejects, even when the database refuses', async () => {
    vi.mocked(recordCode).mockRejectedValue(new Error('quota'));
    await using effects = createEffects();
    const record = effects.use($recordCode);

    await expect(record(code)).resolves.toBeUndefined();
  });
});

describe('$clearHistory', () => {
  it('erases the database and empties the list', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(1)]);
    await using effects = createEffects();
    const history = await effects.use($history);
    const clear = await effects.use($clearHistory);

    await clear();

    flush();
    expect(clearHistory).toHaveBeenCalledOnce();
    expect(history()).toEqual([]);
  });

  it('leaves the list alone when the database refuses', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(1)]);
    vi.mocked(clearHistory).mockRejectedValue(new Error('blocked'));
    await using effects = createEffects();
    const history = await effects.use($history);
    const clear = await effects.use($clearHistory);

    flush();
    await expect(clear()).rejects.toThrow();

    expect(history()).toEqual([item(1)]);
  });
});

describe('$deleteCode', () => {
  it('erases one scan and drops it from the list', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(3), entry(2), entry(1)]);
    await using effects = createEffects();
    const history = await effects.use($history);
    const remove = await effects.use($deleteCode);

    await remove(2);

    flush();
    expect(deleteCode).toHaveBeenCalledExactlyOnceWith(2);
    expect(history()).toEqual([item(3), item(1)]);
  });

  it('leaves the list alone when the database refuses', async () => {
    vi.mocked(readHistory).mockResolvedValue([entry(1)]);
    vi.mocked(deleteCode).mockRejectedValue(new Error('blocked'));
    await using effects = createEffects();
    const history = await effects.use($history);
    const remove = await effects.use($deleteCode);

    flush();
    await expect(remove(1)).rejects.toThrow();

    expect(history()).toEqual([item(1)]);
  });
});

describe('$entryMenu', () => {
  it('holds the entry whose menu opened until it closes', async () => {
    await using effects = createEffects();
    const entryMenu = effects.use($entryMenu);
    const toggled = effects.use($entryMenuToggled);

    toggled(1, true);
    flush();
    expect(entryMenu()).toBe(1);

    toggled(1, false);
    flush();
    expect(entryMenu()).toBeNull();
  });

  it('ignores a close from a menu that is no longer the open one', async () => {
    await using effects = createEffects();
    const entryMenu = effects.use($entryMenu);
    const toggled = effects.use($entryMenuToggled);

    toggled(1, true);
    flush();

    // Solid applies both at once, so the close can't go by what's showing.
    toggled(2, true);
    toggled(1, false);

    flush();
    expect(entryMenu()).toBe(2);
  });
});
