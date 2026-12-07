import { deleteDB } from 'idb';
import {
  clearHistory,
  deleteCode,
  readHistory,
  recordCode,
} from '../history-db';

const scan = (text: string, createdAt = 1_700_000_000_000) => ({
  origin: 'scanned' as const,
  text,
  format: 'QR_CODE',
  createdAt,
});

beforeEach(async () => {
  await deleteDB('qr');
});

describe('recordCode', () => {
  it('stores the scan and returns it with an id', async () => {
    const entry = await recordCode(scan('hello'));

    expect(entry).toMatchObject(scan('hello'));
    expect(entry.id).toBeTypeOf('number');
    expect(await readHistory()).toEqual([entry]);
  });

  it('gives later scans higher ids', async () => {
    const first = await recordCode(scan('first'));
    const second = await recordCode(scan('second'));

    expect(second.id).toBeGreaterThan(first.id);
  });

  it('keeps repeat scans of the same code as separate entries', async () => {
    await recordCode(scan('same'));
    await recordCode(scan('same'));

    expect(await readHistory()).toHaveLength(2);
  });

  it('keeps where the code came from', async () => {
    await recordCode({ ...scan('made here'), origin: 'generated' });

    expect((await readHistory())[0]?.origin).toBe('generated');
  });
});

describe('readHistory', () => {
  it('is empty before anything is recorded', async () => {
    expect(await readHistory()).toEqual([]);
  });

  it('lists scans newest first', async () => {
    await recordCode(scan('first'));
    await recordCode(scan('second'));
    await recordCode(scan('third'));

    expect((await readHistory()).map((entry) => entry.text)).toEqual([
      'third',
      'second',
      'first',
    ]);
  });
});

describe('deleteCode', () => {
  it('erases only the scan it names', async () => {
    const first = await recordCode(scan('first'));
    const second = await recordCode(scan('second'));

    await deleteCode(first.id);

    expect(await readHistory()).toEqual([second]);
  });

  it('does nothing for a scan that is already gone', async () => {
    const entry = await recordCode(scan('only'));
    await deleteCode(entry.id);

    await deleteCode(entry.id);

    expect(await readHistory()).toEqual([]);
  });
});

describe('clearHistory', () => {
  it('erases every scan', async () => {
    await recordCode(scan('first'));
    await recordCode(scan('second'));

    await clearHistory();

    expect(await readHistory()).toEqual([]);
  });

  it('never reuses the id of an erased scan', async () => {
    const before = await recordCode(scan('before'));
    await clearHistory();
    const after = await recordCode(scan('after'));

    expect(after.id).toBeGreaterThan(before.id);
  });
});
