import { constant, gather, seq, task, withTeardown } from '../../index';
import { createTestController } from '../index';

describe('test controller', () => {
  it('holds a plan once however many times it runs', async () => {
    const effects = createTestController();
    const close = vi.fn();
    const $socket = task(() => withTeardown({}, close));

    effects.run($socket);
    effects.run($socket);
    await effects.release($socket);

    expect(close).toHaveBeenCalledTimes(1);
  });

  it('does nothing when releasing a plan it never ran', async () => {
    const effects = createTestController();
    const close = vi.fn();
    const $socket = task(() => withTeardown({}, close));

    await effects.release($socket);

    expect(close).not.toHaveBeenCalled();
  });

  it('releases everything it holds when disposed', async () => {
    const closeSocket = vi.fn();
    const stopWorker = vi.fn(async () => {});
    const $socket = task(() => withTeardown({}, closeSocket));
    const $worker = task(() => withTeardown({}, stopWorker));

    {
      await using effects = createTestController();
      effects.run($socket);
      await effects.run($worker);
    }

    expect(closeSocket).toHaveBeenCalledTimes(1);
    expect(stopWorker).toHaveBeenCalledTimes(1);
  });

  it('raises a teardown failure when disposed', async () => {
    const effects = createTestController();
    const error = new Error('stuck');
    const $socket = task(() =>
      withTeardown('socket', () => {
        throw error;
      }),
    );
    effects.run($socket);

    const disposed = effects[Symbol.asyncDispose]();

    await expect(disposed).rejects.toHaveProperty('cause', error);
  });

  it('raises every teardown failure together', async () => {
    const effects = createTestController();
    const fail = (): never => {
      throw new Error('stuck');
    };
    effects.run(task(() => withTeardown('socket', fail)));
    effects.run(task(() => withTeardown('worker', fail)));

    const disposed = effects[Symbol.asyncDispose]();

    await expect(disposed).rejects.toBeInstanceOf(AggregateError);
    await expect(disposed).rejects.toHaveProperty('errors.length', 2);
  });

  it('raises each teardown failure once', async () => {
    const effects = createTestController();
    const $socket = task(() =>
      withTeardown('socket', () => {
        throw new Error('stuck');
      }),
    );
    effects.run($socket);
    await expect(effects.release($socket)).rejects.toThrow();

    await expect(effects[Symbol.asyncDispose]()).resolves.toBeUndefined();
  });

  describe('use', () => {
    it('holds a plan for the scope, and releases it on the way out', async () => {
      await using effects = createTestController();
      const close = vi.fn();
      const $socket = task(() => withTeardown('socket', close));

      {
        await using socket = effects.use($socket);
        expect(socket()).toBe('socket');
        expect(close).not.toHaveBeenCalled();
      }

      expect(close).toHaveBeenCalledTimes(1);
    });

    it('gives a promise for a plan that waits', async () => {
      await using effects = createTestController();
      const $socket = task(() => Promise.resolve('socket'));

      await using socket = effects.use($socket);

      await expect(socket()).resolves.toBe('socket');
    });

    it('throws what a failed plan threw when it is called', async () => {
      await using effects = createTestController();
      const $socket = task((): string => {
        throw new Error('refused');
      });

      await using socket = effects.use($socket);

      expect(socket).toThrow('refused');
    });

    it('is a hold of its own each time', async () => {
      await using effects = createTestController();
      const close = vi.fn();
      const $socket = task(() => withTeardown('socket', close));

      await using outer = effects.use($socket);
      {
        await using inner = effects.use($socket);
        expect(inner()).toBe(outer());
      }

      expect(close).not.toHaveBeenCalled();
    });

    it('raises a teardown failure on the way out', async () => {
      await using effects = createTestController();
      const error = new Error('stuck');
      const $socket = task(() =>
        withTeardown('socket', (): void => {
          throw error;
        }),
      );

      const socket = effects.use($socket);
      const left = socket[Symbol.asyncDispose]();

      await expect(left).rejects.toHaveProperty('cause', error);
    });

    it('releases once, however many times it is disposed', async () => {
      await using effects = createTestController();
      const close = vi.fn();
      const $socket = task(() => withTeardown('socket', close));

      const socket = effects.use($socket);
      await socket[Symbol.asyncDispose]();
      await socket[Symbol.asyncDispose]();

      expect(close).toHaveBeenCalledTimes(1);
    });

    it('does not wait for work in flight when the scope ends', async () => {
      await using effects = createTestController();
      const { promise, resolve } = Promise.withResolvers<string>();
      const $socket = task(() => promise);

      let opened;
      {
        await using socket = effects.use(seq([$socket]));
        opened = socket();
      }

      resolve('socket');
      await expect(opened).rejects.toThrow('Released');
    });

    it('leaves teardown of work in flight to the controller', async () => {
      const { promise, resolve } = Promise.withResolvers<string>();
      const close = vi.fn(async () => {});
      const $socket = task(async () => withTeardown(await promise, close));

      {
        await using effects = createTestController();
        {
          await using socket = effects.use($socket);
          void socket();
        }

        expect(close).not.toHaveBeenCalled();
        resolve('socket');
      }

      expect(close).toHaveBeenCalledTimes(1);
    });

    it('raises a late teardown failure with the controller', async () => {
      const effects = createTestController();
      const { promise, resolve } = Promise.withResolvers<string>();
      const error = new Error('stuck');
      const $socket = task(async () =>
        withTeardown(await promise, (): void => {
          throw error;
        }),
      );

      {
        await using socket = effects.use($socket);
        void socket();
      }
      resolve('socket');

      await expect(effects[Symbol.asyncDispose]()).rejects.toHaveProperty(
        'cause',
        error,
      );
    });

    it('is released with the controller when left undisposed', async () => {
      const close = vi.fn();
      const $socket = task(() => withTeardown('socket', close));

      {
        await using effects = createTestController();
        effects.use($socket);
      }

      expect(close).toHaveBeenCalledTimes(1);
    });
  });

  describe('replace', () => {
    it('gives the stand-in in place of the plan', () => {
      const effects = createTestController();
      const connect = vi.fn(() => 'socket');
      const $socket = task(connect);

      effects.replace($socket, constant('fake'));

      expect(effects.run($socket)).toBe('fake');
      expect(connect).not.toHaveBeenCalled();
    });

    it('gives the stand-in to everything that depends on the plan', () => {
      const effects = createTestController();
      const $socket = task(() => 'socket');
      const $channel = task((socket: string) => `${socket}/chat`);
      const $chat = seq([$socket, $channel]);
      const $both = gather([$socket, $chat]);

      effects.replace($socket, constant('fake'));

      expect(effects.run($both)).toEqual(['fake', 'fake/chat']);
    });

    it('takes the input the plan would have', () => {
      const effects = createTestController();
      const $load = task((id: string) => ({ id, name: 'real' }));

      effects.replace(
        $load,
        task((id: string) => ({ id, name: 'fake' })),
      );

      expect(effects.run(seq([constant('a'), $load]))).toEqual({
        id: 'a',
        name: 'fake',
      });
    });

    it('stands in a failure', () => {
      const effects = createTestController();
      const $socket = task(() => 'socket');
      const $chat = seq([$socket, task((socket: string) => socket)]);

      effects.replace(
        $socket,
        task((): string => {
          throw new Error('refused');
        }),
      );

      expect(() => effects.run($chat)).toThrow('refused');
    });

    it('replaces a whole sequence', () => {
      const effects = createTestController();
      const connect = vi.fn(() => 'socket');
      const $chat = seq([task(connect), task((socket: string) => socket)]);

      effects.replace($chat, constant('fake'));

      expect(effects.run($chat)).toBe('fake');
      expect(connect).not.toHaveBeenCalled();
    });

    it('tears the stand-in down in place of the plan', async () => {
      const effects = createTestController();
      const close = vi.fn(() => {});
      const closeFake = vi.fn(() => {});
      const $socket = task(() => withTeardown('socket', close));

      effects.replace(
        $socket,
        task(() => withTeardown('fake', closeFake)),
      );
      effects.run($socket);
      await effects.release($socket);

      expect(closeFake).toHaveBeenCalledTimes(1);
      expect(close).not.toHaveBeenCalled();
    });

    describe('types', () => {
      it('rejects a stand-in that produces something else', () => {
        const effects = createTestController();
        const $socket = task(() => 'socket');

        // @ts-expect-error A number cannot stand in for a string.
        effects.replace($socket, constant(1));
      });

      it('rejects a stand-in that needs a different input', () => {
        const effects = createTestController();
        const $load = task((id: string) => id);
        const $fake = task((id: number) => `${id}`);

        // @ts-expect-error The plan is given a string, not a number.
        effects.replace($load, $fake);
      });

      it('rejects a stand-in that waits where the plan would not', () => {
        const effects = createTestController();
        const $socket = task(() => 'socket');
        const $fake = task(async () => 'fake');

        // @ts-expect-error A sync plan needs a sync stand-in.
        effects.replace($socket, $fake);
      });

      it('rejects a stand-in that never waits where the plan always does', () => {
        const effects = createTestController();
        const $socket = task(async () => 'socket');

        // @ts-expect-error Callers of an async plan are owed a promise.
        effects.replace($socket, constant('fake'));
        effects.replace(
          $socket,
          task(async () => 'fake'),
        );
      });
    });
  });
});
