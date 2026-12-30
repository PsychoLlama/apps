import { RPC, type RpcMessage } from '@lib/messaging/rpc';
import {
  MessagePortTransport,
  type SendOptions,
} from '@lib/messaging/message-port';
import type { HostApi } from '../features/puzzles/host-api';
import { api, type GeneratorApi } from './rpc';

RPC.from<GeneratorApi, HostApi, SendOptions>(
  new MessagePortTransport<RpcMessage, RpcMessage>(self),
  api,
);
