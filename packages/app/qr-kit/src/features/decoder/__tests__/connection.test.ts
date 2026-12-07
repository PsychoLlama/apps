import { RPC, type RpcHandlers, type RpcMessage } from '@lib/messaging/rpc';
import {
  MessagePortTransport,
  type SendOptions,
} from '@lib/messaging/message-port';
import {
  requestCompose,
  requestDecode,
  requestEncode,
  requestParse,
  type DecoderConnection,
} from '../connection';
import type { HostApi } from '../host-api';
import type { DecoderApi, ScanResult } from '../../../decoder-worker/rpc';

const result: ScanResult = {
  text: 'https://example.com',
  format: 'QR_CODE',
  payload: { kind: 'url', url: 'https://example.com' },
};

const grid = { size: 1, modules: Uint8Array.of(1) };

/**
 * Wire a real host↔worker RPC pair over a `MessageChannel`, serving `decode`
 * from a caller-supplied handler. The returned `connection` is exactly what
 * `requestDecode` consumes, so the request rides a genuine transport — id
 * correlation and the transfer list included — rather than a hand-stubbed
 * `rpc.request`.
 */
const setup = (
  decode: RpcHandlers<DecoderApi, SendOptions>['requests']['decode'],
) => {
  const channel = new MessageChannel();
  const handler = vi.fn(decode);
  const parse = vi.fn<
    RpcHandlers<DecoderApi, SendOptions>['requests']['parse']
  >(() => result.payload);
  const compose = vi.fn<
    RpcHandlers<DecoderApi, SendOptions>['requests']['compose']
  >(() => 'tel:5550100');
  const encode = vi.fn<
    RpcHandlers<DecoderApi, SendOptions>['requests']['encode']
  >(() => grid);

  const host = RPC.from<HostApi, DecoderApi, SendOptions>(
    new MessagePortTransport<RpcMessage, RpcMessage>(channel.port1),
    { events: { ready: () => {} } },
  );
  RPC.from<DecoderApi, HostApi, SendOptions>(
    new MessagePortTransport<RpcMessage, RpcMessage>(channel.port2),
    { requests: { decode: handler, parse, compose, encode } },
  );

  // `MessagePort` endpoints stay dormant until started — without this the
  // request would post but never reach the worker side.
  channel.port1.start();
  channel.port2.start();

  // `requestDecode` only ever touches `rpc`; the worker handle is inert here.
  const connection: DecoderConnection = { worker: {} as Worker, rpc: host };
  return { connection, decode: handler, parse, compose, encode };
};

describe('decoder', () => {
  describe('requestDecode', () => {
    it('requests a decode, transferring the bitmap, and resolves with a hit', async () => {
      const { connection, decode } = setup(() => result);

      // A real transferable so the `{ transfer: [bitmap] }` send doesn't trap —
      // the host's handle neuters once posted, proving the frame moved by
      // reference rather than by copy.
      const bitmap = new ArrayBuffer(8) as unknown as ImageBitmap;

      await expect(requestDecode(connection, bitmap)).resolves.toEqual(result);

      expect(decode).toHaveBeenCalledOnce();
      const received = decode.mock.calls[0][0].bitmap as unknown as ArrayBuffer;
      expect(received.byteLength).toBe(8); // arrived intact on the worker side
      expect((bitmap as unknown as ArrayBuffer).byteLength).toBe(0); // gone here
    });

    it('resolves with null on a miss', async () => {
      const { connection } = setup(() => null);

      await expect(
        requestDecode(connection, new ArrayBuffer(8) as unknown as ImageBitmap),
      ).resolves.toBeNull();
    });
  });

  describe('requestParse', () => {
    it('asks the worker what a code carries', async () => {
      const { connection, parse } = setup(() => null);

      await expect(
        requestParse(connection, {
          text: 'https://example.com',
          format: 'QR_CODE',
        }),
      ).resolves.toEqual(result.payload);

      expect(parse.mock.calls[0]?.[0]).toEqual({
        text: 'https://example.com',
        format: 'QR_CODE',
      });
    });
  });

  describe('requestCompose', () => {
    it("asks the worker to spell a code's content", async () => {
      const { connection, compose } = setup(() => null);
      const content = { kind: 'tel', number: '555 0100' } as const;

      await expect(requestCompose(connection, content)).resolves.toBe(
        'tel:5550100',
      );

      expect(compose.mock.calls[0]?.[0]).toEqual({ content });
    });
  });

  describe('requestEncode', () => {
    it('asks the worker for the code that says a text', async () => {
      const { connection, encode } = setup(() => null);

      const code = await requestEncode(connection, 'hello');

      // The channel clones the bytes into another realm's `Uint8Array`,
      // which never equals ours by type.
      expect(code.size).toBe(grid.size);
      expect(Array.from(code.modules)).toEqual(Array.from(grid.modules));

      expect(encode.mock.calls[0]?.[0]).toEqual({ text: 'hello' });
    });
  });
});
