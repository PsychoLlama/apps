import { task, withTeardown } from '@lib/effects';
import { RPC, type RpcMessage } from '@lib/messaging/rpc';
import {
  MessagePortTransport,
  type SendOptions,
} from '@lib/messaging/message-port';
import GeneratorWorker from '../../worker/index?worker';
import type { GeneratorApi } from '../../worker/rpc';
import type { Puzzle, PuzzleRecipe } from '../engine';
import type { HostApi } from './host-api';

/**
 * Generates puzzles in a worker, since a hard one can take over a second
 * on a phone. The worker makes one at a time, in the order asked, and
 * lives as long as the plan is held. Client-only.
 */
export const $generator = task(() => {
  const worker = new GeneratorWorker({ name: 'Puzzle Generator' });
  const rpc = RPC.from<HostApi, GeneratorApi, SendOptions>(
    new MessagePortTransport<RpcMessage, RpcMessage>(worker),
    {},
  );

  const generate = (recipe: PuzzleRecipe): Promise<Puzzle> =>
    rpc.request('generate', recipe);

  return withTeardown(generate, () => {
    rpc.close();
    worker.terminate();
  });
});
