import { createGraph } from '../../graph';
import {
  constant,
  ReleasedError,
  seq,
  task,
  TeardownError,
  withTeardown,
  type Plan,
} from '../../index';
import { release } from '../../release';
import { request } from '../../request';
import { createTestController } from '../../testing';

describe('sequence', () => {
  it('gives each step the value of the one before', () => {
    const effects = createTestController();
    const $double = task((input: number) => input * 2);
    const $label = task((input: number) => `total: ${input}`);
    const $total = seq([constant(5), $double, $label]);

    expect(effects.run($total)).toBe('total: 10');
  });

  it('produces each step before the next begins', async () => {
    const effects = createTestController();
    const order: string[] = [];
    const $socket = task(async () => void order.push('socket'));
    const $channel = task(() => void order.push('channel'));
    const $room = task(() => void order.push('room'));

    await effects.run(seq([$socket, $channel, $room]));

    expect(order).toEqual(['socket', 'channel', 'room']);
  });

  it('nests', () => {
    const effects = createTestController();
    const $double = task((input: number) => input * 2);
    const $quadruple = seq([$double, $double]);

    expect(effects.run(seq([constant(5), $quadruple]))).toBe(20);
  });

  describe('identity', () => {
    it('reaches one node from the same task and input', () => {
      const effects = createTestController();
      const load = vi.fn((id: string) => ({ id }));
      const $user = task(load);

      const first = effects.run(seq([constant('a'), $user]));
      const second = effects.run(seq([constant('a'), $user]));

      expect(second).toBe(first);
      expect(load).toHaveBeenCalledTimes(1);
    });

    it('makes two nodes of one task and two inputs', () => {
      const effects = createTestController();
      const load = vi.fn((id: string) => ({ id }));
      const $user = task(load);

      const first = effects.run(seq([constant('a'), $user]));
      const second = effects.run(seq([constant('b'), $user]));

      expect(first).toEqual({ id: 'a' });
      expect(second).toEqual({ id: 'b' });
      expect(load).toHaveBeenCalledTimes(2);
    });

    it('compares inputs by identity', () => {
      const effects = createTestController();
      const load = vi.fn((options: { id: string }) => options.id);
      const $user = task(load);

      effects.run(seq([constant({ id: 'a' }), $user]));
      effects.run(seq([constant({ id: 'a' }), $user]));

      expect(load).toHaveBeenCalledTimes(2);
    });

    it('reaches one node whichever path produced its input', async () => {
      const effects = createTestController();
      const socket = {};
      const subscribe = vi.fn((it: object) => ({ socket: it }));
      const $subscribe = task(subscribe);
      const $socket = task(() => socket);
      const $socketLater = task(async () => socket);

      const first = effects.run(seq([$socket, $subscribe]));
      const second = await effects.run(seq([$socketLater, $subscribe]));

      expect(second).toBe(first);
      expect(subscribe).toHaveBeenCalledTimes(1);
    });

    it('shares a step with whoever asks for it on its own', async () => {
      const effects = createTestController();
      const close = vi.fn();
      const connect = vi.fn(() => withTeardown({}, close));
      const $socket = task(connect);
      const $chat = seq([$socket, task((socket: object) => socket)]);

      expect(effects.run($chat)).toBe(effects.run($socket));
      expect(connect).toHaveBeenCalledTimes(1);

      await effects.release($chat);
      expect(close).not.toHaveBeenCalled();

      await effects.release($socket);
      expect(close).toHaveBeenCalledTimes(1);
    });

    it('shares a step with every sequence that passes through it', async () => {
      const effects = createTestController();
      const connect = vi.fn(async () => ({}));
      const $socket = task(connect);
      const $chat = seq([$socket, task((socket: object) => socket)]);
      const $presence = seq([$socket, task((socket: object) => socket)]);

      const chat = effects.run($chat);
      const presence = effects.run($presence);

      expect(await presence).toBe(await chat);
      expect(connect).toHaveBeenCalledTimes(1);
    });
  });

  describe('immediacy', () => {
    it('runs steps that are ready without waiting', () => {
      const effects = createTestController();
      const order: string[] = [];
      const $first = task(() => void order.push('first'));
      const $second = task(() => void order.push('second'));
      const $later = task(async () => void order.push('later'));
      const $after = task(() => void order.push('after'));

      void effects.run(seq([$first, $second, $later, $after]));

      expect(order).toEqual(['first', 'second', 'later']);
    });

    it('still returns a promise once a step that took time is in', async () => {
      const effects = createTestController();
      const $five = task(async () => 5);
      const $double = task((input: number) => input * 2);
      await effects.run($five);

      const ten = effects.run(seq([$five, $double]));

      expect(ten).toBeInstanceOf(Promise);
      await expect(ten).resolves.toBe(10);
    });
  });

  describe('lifetime', () => {
    it('tears its steps down last to first', async () => {
      const effects = createTestController();
      const order: string[] = [];
      const $socket = task(() =>
        withTeardown('socket', () => void order.push('socket')),
      );
      const $channel = task((socket: string) =>
        withTeardown(`${socket}/chat`, () => void order.push('channel')),
      );
      const $chat = seq([$socket, $channel]);

      expect(effects.run($chat)).toBe('socket/chat');
      await effects.release($chat);

      expect(order).toEqual(['channel', 'socket']);
    });

    it('finishes tearing a step down before the one that fed it', async () => {
      const effects = createTestController();
      const closed = Promise.withResolvers<void>();
      const order: string[] = [];
      const $socket = task(() =>
        withTeardown('socket', () => void order.push('socket')),
      );
      const $channel = task((socket: string) =>
        withTeardown(`${socket}/chat`, async () => {
          order.push('channel closing');
          await closed.promise;
          order.push('channel closed');
        }),
      );
      const $chat = seq([$socket, $channel]);

      await effects.run($chat);
      const released = effects.release($chat);
      await Promise.resolve();
      expect(order).toEqual(['channel closing']);

      closed.resolve();
      await released;

      expect(order).toEqual(['channel closing', 'channel closed', 'socket']);
    });

    it('keeps a step alive while another sequence holds it', async () => {
      const effects = createTestController();
      const order: string[] = [];
      const $socket = task(() =>
        withTeardown('socket', () => void order.push('socket')),
      );
      const $chat = seq([
        $socket,
        task((socket: string) =>
          withTeardown(socket, () => void order.push('chat')),
        ),
      ]);
      const $presence = seq([
        $socket,
        task((socket: string) =>
          withTeardown(socket, () => void order.push('presence')),
        ),
      ]);

      effects.run($chat);
      effects.run($presence);
      await effects.release($chat);
      expect(order).toEqual(['chat']);

      await effects.release($presence);
      expect(order).toEqual(['chat', 'presence', 'socket']);
    });

    it('stops requesting steps once released', async () => {
      const effects = createTestController();
      const opened = Promise.withResolvers<string>();
      const close = vi.fn();
      const subscribe = vi.fn((socket: string) => socket);
      const $socket = task(async () =>
        withTeardown(await opened.promise, close),
      );
      const $chat = seq([$socket, task(subscribe)]);

      const chat = effects.run($chat);
      const released = effects.release($chat);
      opened.resolve('socket');
      await released;

      expect(subscribe).not.toHaveBeenCalled();
      expect(close).toHaveBeenCalledExactlyOnceWith('socket');
      await expect(chat).rejects.toBeInstanceOf(ReleasedError);
    });

    it('leaves nothing in the graph once released', () => {
      const graph = createGraph();
      const $double = task((input: number) => input * 2);
      const $ten = seq([constant(5), $double]);

      const first = request(graph, $ten, undefined);
      const second = request(graph, $ten, undefined);
      void release(graph, first, []);
      expect(graph.sequences.size).toBe(1);

      void release(graph, second, []);
      expect(graph.sequences.size).toBe(0);
      expect(graph.tasks.size).toBe(0);
      expect(graph.constants.size).toBe(0);
    });
  });

  describe('failure', () => {
    it('fails when a step fails, and goes no further', () => {
      const effects = createTestController();
      const error = new Error('refused');
      const subscribe = vi.fn((socket: string) => socket);
      const $socket = task((): string => {
        throw error;
      });

      expect(() => effects.run(seq([$socket, task(subscribe)]))).toThrow(error);
      expect(subscribe).not.toHaveBeenCalled();
    });

    it('fails when a step that takes time fails', async () => {
      const effects = createTestController();
      const error = new Error('refused');
      const subscribe = vi.fn((socket: string) => socket);
      const $socket = task((): Promise<string> => Promise.reject(error));

      await expect(effects.run(seq([$socket, task(subscribe)]))).rejects.toBe(
        error,
      );
      expect(subscribe).not.toHaveBeenCalled();
    });

    it('fails every sequence that passes through the failed step', async () => {
      const effects = createTestController();
      const error = new Error('refused');
      const connect = vi.fn((): Promise<string> => Promise.reject(error));
      const $socket = task(connect);
      const $chat = seq([$socket, task((socket: string) => socket)]);
      const $presence = seq([$socket, task((socket: string) => socket)]);

      await expect(effects.run($chat)).rejects.toBe(error);
      await expect(effects.run($presence)).rejects.toBe(error);
      expect(connect).toHaveBeenCalledTimes(1);
    });

    it('still tears down the steps before the one that failed', async () => {
      const effects = createTestController();
      const close = vi.fn();
      const $socket = task(() => withTeardown('socket', close));
      const $subscribe = task((socket: string): string => {
        throw new Error(`no channel on ${socket}`);
      });
      const $chat = seq([$socket, $subscribe]);

      expect(() => effects.run($chat)).toThrow('no channel on socket');
      await effects.release($chat);

      expect(close).toHaveBeenCalledExactlyOnceWith('socket');
    });

    it('gives a teardown failure to whoever released last', async () => {
      const effects = createTestController();
      const error = new Error('stuck');
      const $socket = task(() =>
        withTeardown('socket', () => {
          throw error;
        }),
      );
      const $chat = seq([$socket, task((socket: string) => socket)]);
      const $presence = seq([$socket, task((socket: string) => socket)]);
      effects.run($chat);
      effects.run($presence);

      await expect(effects.release($chat)).resolves.toBeUndefined();
      await expect(effects.release($presence)).rejects.toHaveProperty(
        'cause',
        error,
      );
    });

    it('carries on tearing down after a teardown fails', async () => {
      const effects = createTestController();
      const close = vi.fn();
      const error = new Error('stuck');
      const $socket = task(() => withTeardown('socket', close));
      const $channel = task((socket: string) =>
        withTeardown(socket, () => {
          throw error;
        }),
      );
      const $chat = seq([$socket, $channel]);

      await effects.run($chat);
      const released = effects.release($chat);

      await expect(released).rejects.toBeInstanceOf(TeardownError);
      expect(close).toHaveBeenCalledTimes(1);
    });
  });

  describe('types', () => {
    it('takes the first input and produces the last value', () => {
      const $length = task((word: string) => word.length);
      const $double = task((input: number) => input * 2);
      const $twice = seq([$length, $double]);

      expectTypeOf($twice).toExtend<Plan<string, number>>();
      expectTypeOf($twice).not.toExtend<Plan<void, number>>();
    });

    it('is complete when its first step is', () => {
      const $double = task((input: number) => input * 2);
      const $ten = seq([constant(5), $double]);

      expectTypeOf($ten).toExtend<Plan<void, number>>();
    });

    it('starts from a plan known only as a plan', () => {
      // What a library hands out: `Plan`, not the kind of node behind
      // it. One of the kinds, a constant, takes anything.
      const $word = task(() => 'tide') as Plan<void, string, 'sync'>;
      const $length = seq([$word, task((word: string) => word.length)]);

      expectTypeOf($length).toExtend<Plan<void, number, 'sync'>>();
    });

    it('takes what a first step known only as a plan takes', () => {
      const $double = task((input: number) => input * 2) as Plan<
        number,
        number
      >;
      const $label = seq([$double, task((doubled: number) => `${doubled}`)]);

      expectTypeOf($label).toExtend<Plan<number, string>>();
      expectTypeOf($label).not.toExtend<Plan<void, string>>();
    });

    it('rejects a step that cannot take the value before it', () => {
      const $length = task((word: string) => word.length);

      // @ts-expect-error A number is not a word.
      seq([constant(5), $length]);
    });

    it('is sync when every step is', () => {
      const effects = createTestController();
      const $double = task((input: number) => input * 2);
      const $ten = seq([constant(5), $double]);

      expectTypeOf($ten).toExtend<Plan<void, number, 'sync'>>();
      expectTypeOf(effects.run($ten)).toEqualTypeOf<number>();
    });

    it('is either when a step may wait and none always does', () => {
      const effects = createTestController();
      const $socket = task(() => withTeardown('socket', async () => {}));
      const $label = task((socket: string) => `${socket}!`);
      const $chat = seq([$socket, $label]);

      expectTypeOf($chat).not.toExtend<Plan<void, string, 'sync'>>();
      expectTypeOf(effects.run($chat)).toEqualTypeOf<
        string | Promise<string>
      >();
    });

    it('is async when any step is', () => {
      const effects = createTestController();
      const $double = task(async (input: number) => input * 2);
      const $label = task((input: number) => `${input}`);
      const $ten = seq([constant(5), $double, $label]);

      expectTypeOf($ten).toExtend<Plan<void, string, 'async'>>();
      expectTypeOf($ten).not.toExtend<Plan<void, string, 'sync'>>();
      expectTypeOf(effects.run($ten)).toEqualTypeOf<Promise<string>>();
    });
  });
});
