import { constant, gather, seq, task, withTeardown } from '../../index';
import { createTestController } from '../index';

describe('test controller', () => {
  it('holds a plan once however many times it is used', async () => {
    const effects = createTestController();
    const close = vi.fn();
    const $socket = task(() => withTeardown({}, close));

    effects.use($socket);
    effects.use($socket);
    await effects.release($socket);

    expect(close).toHaveBeenCalledTimes(1);
  });

  it('does nothing when releasing a plan it never used', async () => {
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
      effects.use($socket);
      await effects.use($worker);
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
    effects.use($socket);

    const disposed = effects[Symbol.asyncDispose]();

    await expect(disposed).rejects.toHaveProperty('cause', error);
  });

  it('raises every teardown failure together', async () => {
    const effects = createTestController();
    const fail = (): never => {
      throw new Error('stuck');
    };
    effects.use(task(() => withTeardown('socket', fail)));
    effects.use(task(() => withTeardown('worker', fail)));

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
    effects.use($socket);
    await expect(effects.release($socket)).rejects.toThrow();

    await expect(effects[Symbol.asyncDispose]()).resolves.toBeUndefined();
  });

  describe('createScope', () => {
    it('holds plans until it ends', async () => {
      await using effects = createTestController();
      const close = vi.fn();
      const $socket = task(() => withTeardown('socket', close));

      {
        await using scope = effects.createScope();
        expect(scope.use($socket)).toBe('socket');
        expect(close).not.toHaveBeenCalled();
      }

      expect(close).toHaveBeenCalledTimes(1);
    });

    it('shares a run with other holders, and holds it apart from them', async () => {
      await using effects = createTestController();
      const close = vi.fn();
      const open = vi.fn(() => withTeardown('socket', close));
      const $socket = task(open);

      effects.use($socket);
      await using outer = effects.createScope();
      outer.use($socket);
      {
        await using inner = effects.createScope();
        inner.use($socket);
      }
      await effects.release($socket);

      expect(open).toHaveBeenCalledTimes(1);
      expect(close).not.toHaveBeenCalled();
    });

    it('releases one plan ahead of the rest', async () => {
      await using effects = createTestController();
      const close = vi.fn();
      const stop = vi.fn();
      const $socket = task(() => withTeardown('socket', close));
      const $worker = task(() => withTeardown('worker', stop));

      await using scope = effects.createScope();
      scope.use($socket);
      scope.use($worker);
      await scope.release($socket);

      expect(close).toHaveBeenCalledTimes(1);
      expect(stop).not.toHaveBeenCalled();
    });

    it('raises a teardown failure on the way out', async () => {
      await using effects = createTestController();
      const error = new Error('stuck');
      const $socket = task(() =>
        withTeardown('socket', (): void => {
          throw error;
        }),
      );

      const scope = effects.createScope();
      scope.use($socket);
      const left = scope[Symbol.asyncDispose]();

      await expect(left).rejects.toHaveProperty('cause', error);
    });

    it('releases once, however many times it is disposed', async () => {
      await using effects = createTestController();
      const close = vi.fn();
      const $socket = task(() => withTeardown('socket', close));

      const scope = effects.createScope();
      scope.use($socket);
      await scope[Symbol.asyncDispose]();
      await scope[Symbol.asyncDispose]();

      expect(close).toHaveBeenCalledTimes(1);
    });

    it('does not wait for work in flight when the scope ends', async () => {
      await using effects = createTestController();
      const { promise, resolve } = Promise.withResolvers<string>();
      const $socket = task(() => promise);

      let opened;
      {
        await using scope = effects.createScope();
        opened = scope.use(seq([$socket]));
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
          await using scope = effects.createScope();
          void scope.use($socket);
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
        await using scope = effects.createScope();
        void scope.use($socket);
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
        effects.createScope().use($socket);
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

      expect(effects.use($socket)).toBe('fake');
      expect(connect).not.toHaveBeenCalled();
    });

    it('gives the stand-in to everything that depends on the plan', () => {
      const effects = createTestController();
      const $socket = task(() => 'socket');
      const $channel = task((socket: string) => `${socket}/chat`);
      const $chat = seq([$socket, $channel]);
      const $both = gather([$socket, $chat]);

      effects.replace($socket, constant('fake'));

      expect(effects.use($both)).toEqual(['fake', 'fake/chat']);
    });

    it('takes the input the plan would have', () => {
      const effects = createTestController();
      const $load = task((id: string) => ({ id, name: 'real' }));

      effects.replace(
        $load,
        task((id: string) => ({ id, name: 'fake' })),
      );

      expect(effects.use(seq([constant('a'), $load]))).toEqual({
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

      expect(() => effects.use($chat)).toThrow('refused');
    });

    it('replaces a whole sequence', () => {
      const effects = createTestController();
      const connect = vi.fn(() => 'socket');
      const $chat = seq([task(connect), task((socket: string) => socket)]);

      effects.replace($chat, constant('fake'));

      expect(effects.use($chat)).toBe('fake');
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
      effects.use($socket);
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
