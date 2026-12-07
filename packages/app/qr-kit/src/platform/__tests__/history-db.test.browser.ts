import { deleteDB } from 'idb';
import {
  clearHistory,
  deleteScan,
  readHistory,
  recordScan,
} from '../history-db';

const scan = (text: string, scannedAt = 1_700_000_000_000) => ({
  text,
  format: 'QR_CODE',
  scannedAt,
});

beforeEach(async () => {
  await deleteDB('@app/qr');
});

describe('recordScan', () => {
  it('stores the scan and returns it with an id', async () => {
    const entry = await recordScan(scan('hello'));

    expect(entry).toMatchObject(scan('hello'));
    expect(entry.id).toBeTypeOf('number');
    expect(await readHistory()).toEqual([entry]);
  });

  it('gives later scans higher ids', async () => {
    const first = await recordScan(scan('first'));
    const second = await recordScan(scan('second'));

    expect(second.id).toBeGreaterThan(first.id);
  });

  it('keeps repeat scans of the same code as separate entries', async () => {
    await recordScan(scan('same'));
    await recordScan(scan('same'));

    expect(await readHistory()).toHaveLength(2);
  });
});

describe('readHistory', () => {
  it('is empty before anything is recorded', async () => {
    expect(await readHistory()).toEqual([]);
  });

  it('lists scans newest first', async () => {
    await recordScan(scan('first'));
    await recordScan(scan('second'));
    await recordScan(scan('third'));

    expect((await readHistory()).map((entry) => entry.text)).toEqual([
      'third',
      'second',
      'first',
    ]);
  });
});

describe('deleteScan', () => {
  it('erases only the scan it names', async () => {
    const first = await recordScan(scan('first'));
    const second = await recordScan(scan('second'));

    await deleteScan(first.id);

    expect(await readHistory()).toEqual([second]);
  });

  it('does nothing for a scan that is already gone', async () => {
    const entry = await recordScan(scan('only'));
    await deleteScan(entry.id);

    await deleteScan(entry.id);

    expect(await readHistory()).toEqual([]);
  });
});

describe('clearHistory', () => {
  it('erases every scan', async () => {
    await recordScan(scan('first'));
    await recordScan(scan('second'));

    await clearHistory();

    expect(await readHistory()).toEqual([]);
  });

  it('never reuses the id of an erased scan', async () => {
    const before = await recordScan(scan('before'));
    await clearHistory();
    const after = await recordScan(scan('after'));

    expect(after.id).toBeGreaterThan(before.id);
  });
});
