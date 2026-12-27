import { createTestController } from '@lib/effects/testing';
import {
  createDecoder,
  terminateDecoder,
  type DecoderConnection,
} from '../connection';
import { $decoder } from '../decoder';

// Never spawn the real `?worker` module.
vi.mock('../connection', () => ({
  createDecoder: vi.fn(),
  terminateDecoder: vi.fn(),
}));

const connection = {} as DecoderConnection;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(createDecoder).mockResolvedValue(connection);
});

describe('$decoder', () => {
  it('yields the live connection', async () => {
    await using effects = createTestController();

    await expect(effects.use($decoder)).resolves.toBe(connection);
  });

  it('terminates the worker on release', async () => {
    await using effects = createTestController();

    {
      await using scope = effects.createScope();
      await scope.use($decoder);
      expect(terminateDecoder).not.toHaveBeenCalled();
    }

    expect(terminateDecoder).toHaveBeenCalledWith(connection);
  });
});
