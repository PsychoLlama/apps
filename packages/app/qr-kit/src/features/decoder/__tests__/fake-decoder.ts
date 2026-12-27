import type { DecoderApi } from '../../../decoder-worker/rpc';
import type { DecoderConnection } from '../connection';

type Requests = DecoderApi['requests'];

/**
 * A decoder with no worker behind it, to put in `$decoder`'s place. Each
 * request is answered by the mock of the same name, and rejects if the
 * mock throws.
 */
export const createFakeDecoder = () => {
  const requests = {
    parse: vi.fn<Requests['parse']>(),
    compose: vi.fn<Requests['compose']>(),
    encode: vi.fn<Requests['encode']>(),
  };

  const request = async (
    name: keyof typeof requests,
    params: never,
  ): Promise<unknown> => requests[name](params);

  return {
    ...requests,
    connection: { rpc: { request } } as unknown as DecoderConnection,
  };
};
