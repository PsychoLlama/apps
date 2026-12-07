import { createTestController } from '@lib/effects/testing';
import {
  createDecoder,
  requestEncode,
  requestParse,
  terminateDecoder,
  type DecoderConnection,
} from '../connection';
import { $decoder, $loadResult } from '../decoder';

// Never spawn the real `?worker` module.
vi.mock('../connection', () => ({
  createDecoder: vi.fn(),
  terminateDecoder: vi.fn(),
  requestParse: vi.fn(),
  requestEncode: vi.fn(),
}));

const connection = {} as DecoderConnection;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(createDecoder).mockResolvedValue(connection);
});

describe('decoder effects', () => {
  describe('$decoder', () => {
    it('yields the live connection', async () => {
      await using effects = createTestController();

      await expect(effects.run($decoder)).resolves.toBe(connection);
    });

    it('terminates the worker on release', async () => {
      await using effects = createTestController();

      {
        await using compute = effects.use($decoder);
        await compute();
        expect(terminateDecoder).not.toHaveBeenCalled();
      }

      expect(terminateDecoder).toHaveBeenCalledWith(connection);
    });
  });

  describe('$loadResult', () => {
    const grid = { size: 1, modules: Uint8Array.of(1) };

    beforeEach(() => {
      vi.mocked(requestParse).mockResolvedValue({ kind: 'text' });
      vi.mocked(requestEncode).mockResolvedValue(grid);
    });

    it('attaches what the code carries and its picture', async () => {
      await using effects = createTestController();
      const load = await effects.run($loadResult);

      await expect(load({ text: 'hi', format: 'QR_CODE' })).resolves.toEqual({
        text: 'hi',
        format: 'QR_CODE',
        payload: { kind: 'text' },
        code: grid,
      });
    });

    it('draws nothing for another symbology', async () => {
      await using effects = createTestController();
      const load = await effects.run($loadResult);

      const result = await load({ text: '9780306406157', format: 'EAN_13' });

      expect(result.code).toBeNull();
      expect(requestEncode).not.toHaveBeenCalled();
    });

    it('still loads when the code cannot be drawn', async () => {
      vi.mocked(requestEncode).mockRejectedValue(new Error('too long'));
      await using effects = createTestController();
      const load = await effects.run($loadResult);

      const result = await load({ text: 'hi', format: 'QR_CODE' });

      expect(result).toMatchObject({ payload: { kind: 'text' }, code: null });
    });
  });
});
