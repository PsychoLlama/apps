import { task } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import { createFakeDecoder } from '../../decoder/__tests__/fake-decoder';
import { $decoder } from '../../decoder/decoder';
import { $loadResult } from '../load-result';

const decoder = createFakeDecoder();
const grid = { size: 1, modules: Uint8Array.of(1) };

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
  decoder.encode.mockReturnValue(grid);
});

describe('$loadResult', () => {
  it('attaches what the code carries and its picture', async () => {
    await using effects = createEffects();
    const load = await effects.use($loadResult);

    await expect(load({ text: 'hi', format: 'QR_CODE' })).resolves.toEqual({
      text: 'hi',
      format: 'QR_CODE',
      payload: { kind: 'text' },
      code: grid,
    });
  });

  it('draws nothing for another symbology', async () => {
    await using effects = createEffects();
    const load = await effects.use($loadResult);

    const result = await load({ text: '9780306406157', format: 'EAN_13' });

    expect(result.code).toBeNull();
    expect(decoder.encode).not.toHaveBeenCalled();
  });

  it('still loads when the code cannot be drawn', async () => {
    decoder.encode.mockImplementation(() => {
      throw new Error('too long');
    });
    await using effects = createEffects();
    const load = await effects.use($loadResult);

    const result = await load({ text: 'hi', format: 'QR_CODE' });

    expect(result).toMatchObject({ payload: { kind: 'text' }, code: null });
  });
});
