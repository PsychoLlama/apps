import { createGraph } from '../../graph';
import {
  constant,
  gather,
  seq,
  task,
  TeardownError,
  withTeardown,
  type Plan,
} from '../../index';
import { release } from '../../release';
import { request } from '../../request';
import { createTestController } from '../../testing';

describe('gather', () => {
  it('produces the value of every branch, in order', () => {
    const effects = createTestController();
    const $socket = task(() => 'socket');
    const $user = task(() => ({ id: 'a' }));

    expect(effects.run(gather([$socket, $user]))).toEqual([
      'socket',
      { id: 'a' },
    ]);
  });

  it('gives every branch the same input', () => {
    const effects = createTestController();
    const $double = task((input: number) => input * 2);
    const $square = task((input: number) => input ** 2);
    const $both = seq([constant(5), gather([$double, $square])]);

    expect(effects.run($both)).toEqual([10, 25]);
  });

  it('starts every branch before any has finished', async () => {
    const effects = createTestController();
    const opened = Promise.withResolvers<string>();
    const order: string[] = [];
    const $socket = task(() => {
      order.push('socket');
      return opened.promise;
    });
    const $user = task(() => {
      order.push('user');
      return 'user';
    });

    const both = effects.run(gather([$socket, $user]));
    expect(order).toEqual(['socket', 'user']);

    opened.resolve('socket');
    await expect(both).resolves.toEqual(['socket', 'user']);
  });

  it('feeds its values to the next step', () => {
    const effects = createTestController();
    const $socket = task(() => 'socket');
    const $user = task(() => 'user');
    const $subscribe = task(
      ([socket, user]: [string, string]) => `${socket}/${user}`,
    );

    expect(effects.run(seq([gather([$socket, $user]), $subscribe]))).toBe(
      'socket/user',
    );
  });

  describe('identity', () => {
    it('produces one tuple for the same branches, wherever written', () => {
      const effects = createTestController();
      const $socket = task(() => 'socket');
      const $user = task(() => 'user');

      const first = effects.run(gather([$socket, $user]));
      const second = effects.run(gather([$socket, $user]));

      expect(second).toBe(first);
    });

    it('produces another tuple for another order or length', () => {
      const effects = createTestController();
      const $socket = task(() => 'socket');
      const $user = task(() => 'user');

      const both = effects.run(gather([$socket, $user]));

      expect(effects.run(gather([$user, $socket]))).not.toBe(both);
      expect(effects.run(gather([$socket]))).not.toBe(both);
    });

    it('is identified by the nodes its branches reach', () => {
      const effects = createTestController();
      const $socket = task(() => 'socket');
      const $nested = gather([$socket, constant('user')]);

      const first = effects.run(gather([$nested, constant(1)]));
      const second = effects.run(
        gather([gather([$socket, constant('user')]), constant(1)]),
      );

      expect(second).toBe(first);
    });

    it('produces a tuple for each input', () => {
      const effects = createTestController();
      const $double = task((input: number) => input * 2);
      const $square = task((input: number) => input ** 2);
      const $both = gather([$double, $square]);

      const five = effects.run(seq([constant(5), $both]));
      const fiveAgain = effects.run(seq([constant(5), $both]));
      const six = effects.run(seq([constant(6), $both]));

      expect(fiveAgain).toBe(five);
      expect(six).toEqual([12, 36]);
    });

    it('shares what follows it, wherever it was written', () => {
      const effects = createTestController();
      const subscribe = vi.fn((both: [string, string]) => both.join('/'));
      const $socket = task(() => 'socket');
      const $user = task(() => 'user');
      const $subscribe = task(subscribe);

      effects.run(seq([gather([$socket, $user]), $subscribe]));
      effects.run(seq([gather([$socket, $user]), $subscribe]));

      expect(subscribe).toHaveBeenCalledTimes(1);
    });

    it('shares its branches with whoever asks for them alone', () => {
      const effects = createTestController();
      const connect = vi.fn(() => ({}));
      const $socket = task(connect);

      const [socket] = effects.run(gather([$socket, constant('user')]));

      expect(effects.run($socket)).toBe(socket);
      expect(connect).toHaveBeenCalledTimes(1);
    });
  });

  describe('lifetime', () => {
    it('tears every branch down when released', async () => {
      const effects = createTestController();
      const closeSocket = vi.fn(() => {});
      const stopWorker = vi.fn(() => {});
      const $socket = task(() => withTeardown('socket', closeSocket));
      const $worker = task(() => withTeardown('worker', stopWorker));
      const $both = gather([$socket, $worker]);

      effects.run($both);
      await effects.release($both);

      expect(closeSocket).toHaveBeenCalledTimes(1);
      expect(stopWorker).toHaveBeenCalledTimes(1);
    });

    it('waits for every branch to finish tearing down', async () => {
      const effects = createTestController();
      const closed = Promise.withResolvers<void>();
      const order: string[] = [];
      const $socket = task(() =>
        withTeardown('socket', async () => {
          await closed.promise;
          order.push('socket');
        }),
      );
      const $worker = task(() =>
        withTeardown('worker', () => void order.push('worker')),
      );
      const $both = gather([$socket, $worker]);

      await effects.run($both);
      const released = effects.release($both).then(() => order.push('done'));
      await Promise.resolve();
      expect(order).toEqual(['worker']);

      closed.resolve();
      await released;

      expect(order).toEqual(['worker', 'socket', 'done']);
    });

    it('is torn down after the step it feeds', async () => {
      const effects = createTestController();
      const order: string[] = [];
      const $socket = task(() =>
        withTeardown('socket', () => void order.push('socket')),
      );
      const $user = task(() =>
        withTeardown('user', () => void order.push('user')),
      );
      const $subscribe = task((both: [string, string]) =>
        withTeardown(both, () => void order.push('subscription')),
      );
      const $chat = seq([gather([$socket, $user]), $subscribe]);

      effects.run($chat);
      await effects.release($chat);

      expect(order[0]).toBe('subscription');
      expect(order).toHaveLength(3);
    });
  });

  describe('graph', () => {
    it('leaves nothing behind once released', () => {
      const graph = createGraph();
      const $both = gather([task(() => 'socket'), constant('user')]);

      const first = request(graph, $both, undefined);
      const second = request(graph, $both, undefined);
      void release(graph, first, []);
      expect(graph.gathers.longer.size).toBe(1);

      void release(graph, second, []);
      expect(graph.gathers.longer.size).toBe(0);
      expect(graph.tasks.size).toBe(0);
      expect(graph.constants.size).toBe(0);
    });
  });

  describe('failure', () => {
    it('fails when a branch fails', () => {
      const effects = createTestController();
      const error = new Error('refused');
      const $socket = task((): string => {
        throw error;
      });

      expect(() => effects.run(gather([constant('user'), $socket]))).toThrow(
        error,
      );
    });

    it('fails as soon as a branch does, without the rest', async () => {
      const effects = createTestController();
      const error = new Error('refused');
      const $socket = task((): Promise<string> => Promise.reject(error));
      const $never = task(() => new Promise<string>(() => {}));

      await expect(effects.run(gather([$never, $socket]))).rejects.toBe(error);
    });

    it('still tears down the branches that were produced', async () => {
      const effects = createTestController();
      const close = vi.fn(() => {});
      const $socket = task(() => withTeardown('socket', close));
      const $worker = task((): string => {
        throw new Error('refused');
      });
      const $both = gather([$socket, $worker]);

      expect(() => effects.run($both)).toThrow('refused');
      await effects.release($both);

      expect(close).toHaveBeenCalledTimes(1);
    });

    it('reports every branch whose teardown failed', async () => {
      const effects = createTestController();
      const fail = (): void => {
        throw new Error('stuck');
      };
      const $both = gather([
        task(() => withTeardown('socket', fail)),
        task(() => withTeardown('worker', fail)),
      ]);

      effects.run($both);
      const released = effects.release($both);

      await expect(released).rejects.toBeInstanceOf(AggregateError);
      await expect(released).rejects.toHaveProperty(
        'errors.0',
        expect.any(TeardownError),
      );
    });
  });

  describe('types', () => {
    it('produces a tuple of the branch values', () => {
      const effects = createTestController();
      const $both = gather([task(() => 'socket'), task(() => 1)]);

      expectTypeOf($both).toExtend<Plan<void, [string, number], 'sync'>>();
      expectTypeOf(effects.run($both)).toEqualTypeOf<[string, number]>();
    });

    it('takes an input every branch accepts', () => {
      const $double = task((input: number) => input * 2);
      const $label = task((input: number) => `${input}`);
      const $both = gather([$double, $label, constant(true)]);

      expectTypeOf($both).toExtend<Plan<number, [number, string, boolean]>>();
      expectTypeOf($both).not.toExtend<Plan<string, unknown>>();
    });

    it('takes all of what each branch asks for', () => {
      const $id = task((input: { id: string }) => input.id);
      const $name = task((input: { name: string }) => input.name);
      const $both = gather([$id, $name]);

      expectTypeOf($both).toExtend<
        Plan<{ id: string; name: string }, [string, string]>
      >();
      expectTypeOf($both).not.toExtend<Plan<{ id: string }, unknown>>();
    });

    it('is async when any branch is', () => {
      const effects = createTestController();
      const $both = gather([task(() => 'socket'), task(async () => 1)]);

      expectTypeOf(effects.run($both)).toEqualTypeOf<
        Promise<[string, number]>
      >();
    });
  });
});
