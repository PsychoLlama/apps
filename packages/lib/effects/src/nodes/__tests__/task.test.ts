import {
  ReleasedError,
  task,
  TeardownError,
  withTeardown,
  type Plan,
} from '../../index';
import { createTestController } from '../../testing';

describe('task', () => {
  it('produces a value', () => {
    const effects = createTestController();
    const $greeting = task(() => 'hello');

    expect(effects.use($greeting)).toBe('hello');
  });

  it('waits for work that takes time', async () => {
    const effects = createTestController();
    const $greeting = task(async () => 'hello');

    await expect(effects.use($greeting)).resolves.toBe('hello');
  });

  it('runs once however many ask', () => {
    const effects = createTestController();
    const connect = vi.fn(() => ({}));
    const $socket = task(connect);

    const first = effects.use($socket);
    const second = effects.use($socket);

    expect(second).toBe(first);
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it('is joined while still in flight', async () => {
    const effects = createTestController();
    const ready = Promise.withResolvers<object>();
    const start = vi.fn(() => ready.promise);
    const $worker = task(start);

    const first = effects.use($worker);
    const second = effects.use($worker);
    ready.resolve({});

    expect(await second).toBe(await first);
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('still returns a promise after work that took time', async () => {
    const effects = createTestController();
    const $greeting = task(async () => 'hello');
    await effects.use($greeting);

    const again = effects.use($greeting);

    expect(again).toBeInstanceOf(Promise);
    await expect(again).resolves.toBe('hello');
  });

  it('is a different task from one that reads the same', () => {
    const effects = createTestController();
    const $first = task(() => ({}));
    const $second = task(() => ({}));

    expect(effects.use($first)).not.toBe(effects.use($second));
  });

  it('is produced separately in each graph', () => {
    const $session = task(() => ({}));

    const first = createTestController().use($session);
    const second = createTestController().use($session);

    expect(second).not.toBe(first);
  });

  describe('lifetime', () => {
    it('tears down when its last hold is released', async () => {
      const effects = createTestController();
      const socket = {};
      const close = vi.fn();
      const $socket = task(() => withTeardown(socket, close));

      expect(effects.use($socket)).toBe(socket);
      expect(close).not.toHaveBeenCalled();

      await effects.release($socket);

      expect(close).toHaveBeenCalledExactlyOnceWith(socket);
    });

    it('is produced afresh after teardown', async () => {
      const effects = createTestController();
      const connect = vi.fn(() => withTeardown({}, () => {}));
      const $socket = task(connect);

      const first = effects.use($socket);
      await effects.release($socket);
      const second = effects.use($socket);

      expect(second).not.toBe(first);
      expect(connect).toHaveBeenCalledTimes(2);
    });

    it('waits for its work before tearing down', async () => {
      const effects = createTestController();
      const opened = Promise.withResolvers<string>();
      const close = vi.fn();
      const $socket = task(async () =>
        withTeardown(await opened.promise, close),
      );

      const socket = effects.use($socket);
      const released = effects.release($socket);
      await Promise.resolve();
      expect(close).not.toHaveBeenCalled();

      opened.resolve('socket');
      await released;

      expect(close).toHaveBeenCalledExactlyOnceWith('socket');
      await expect(socket).resolves.toBe('socket');
    });

    it('starts again only once teardown has finished', async () => {
      const effects = createTestController();
      const closed = Promise.withResolvers<void>();
      const order: string[] = [];
      const $socket = task(() => {
        order.push('open');
        return withTeardown({}, () => {
          order.push('close');
          return closed.promise;
        });
      });

      await effects.use($socket);
      const released = effects.release($socket);
      const again = effects.use($socket);
      await Promise.resolve();
      expect(order).toEqual(['open', 'close']);

      closed.resolve();
      await released;
      await again;

      expect(order).toEqual(['open', 'close', 'open']);
    });

    it('never starts work that was released before its turn', async () => {
      const effects = createTestController();
      const closed = Promise.withResolvers<void>();
      const connect = vi.fn(() => withTeardown({}, () => closed.promise));
      const $socket = task(connect);

      await effects.use($socket);
      const released = effects.release($socket);
      const again = effects.use($socket);
      const releasedAgain = effects.release($socket);
      closed.resolve();
      await released;
      await releasedAgain;

      expect(connect).toHaveBeenCalledTimes(1);
      await expect(again).rejects.toBeInstanceOf(ReleasedError);
    });
  });

  describe('failure', () => {
    it('throws what its work threw', () => {
      const effects = createTestController();
      const error = new Error('refused');
      const $socket = task(() => {
        throw error;
      });

      expect(() => effects.use($socket)).toThrow(error);
    });

    it('rejects with what its work rejected with', async () => {
      const effects = createTestController();
      const error = new Error('refused');
      const $socket = task(() => Promise.reject(error));

      await expect(effects.use($socket)).rejects.toBe(error);
    });

    it('fails everyone who asks, without running again', async () => {
      const effects = createTestController();
      const error = new Error('refused');
      const connect = vi.fn(() => Promise.reject(error));
      const $socket = task(connect);

      await expect(effects.use($socket)).rejects.toBe(error);
      await expect(effects.use($socket)).rejects.toBe(error);
      expect(connect).toHaveBeenCalledTimes(1);
    });

    it('tries again once released', async () => {
      const effects = createTestController();
      const connect = vi
        .fn<() => string>()
        .mockImplementationOnce(() => {
          throw new Error('refused');
        })
        .mockReturnValue('socket');
      const $socket = task(connect);

      expect(() => effects.use($socket)).toThrow('refused');
      await effects.release($socket);

      expect(effects.use($socket)).toBe('socket');
    });

    it('reports a teardown that throws', async () => {
      const effects = createTestController();
      const error = new Error('stuck');
      const $socket = task(() =>
        withTeardown('socket', () => {
          throw error;
        }),
      );

      effects.use($socket);
      const released = effects.release($socket);

      await expect(released).rejects.toBeInstanceOf(TeardownError);
      await expect(released).rejects.toHaveProperty('cause', error);
    });

    it('reports a teardown that rejects', async () => {
      const effects = createTestController();
      const error = new Error('stuck');
      const $socket = task(() =>
        withTeardown('socket', () => Promise.reject(error)),
      );

      await effects.use($socket);
      const released = effects.release($socket);

      await expect(released).rejects.toHaveProperty('cause', error);
    });

    it('starts again after a teardown that failed', async () => {
      const effects = createTestController();
      const connect = vi.fn(() =>
        withTeardown('socket', () => Promise.reject(new Error('stuck'))),
      );
      const $socket = task(connect);

      await effects.use($socket);
      const released = effects.release($socket);
      const again = effects.use($socket);
      await expect(released).rejects.toBeInstanceOf(TeardownError);

      await expect(again).resolves.toBe('socket');
      expect(connect).toHaveBeenCalledTimes(2);
    });
  });

  describe('types', () => {
    it('infers the input from the parameter', () => {
      const $length = task((word: string) => word.length);

      expectTypeOf($length).toExtend<Plan<string, number>>();
    });

    it('unwraps a promised value', () => {
      const $length = task(async (word: string) => word.length);

      expectTypeOf($length).toExtend<Plan<string, number>>();
    });

    it('is complete when it takes no input', () => {
      expectTypeOf(task(() => 1)).toExtend<Plan<void, number>>();
    });

    it('is not complete while it needs an input', () => {
      const $length = task((word: string) => word.length);

      expectTypeOf($length).not.toExtend<Plan<void, number>>();
    });

    it('is sync when the work returns a value', () => {
      const effects = createTestController();
      const $one = task(() => 1);

      expectTypeOf($one).toExtend<Plan<void, number, 'sync'>>();
      expectTypeOf(effects.use($one)).toEqualTypeOf<number>();
    });

    it('is async when the work returns a promise', () => {
      const effects = createTestController();
      const $one = task(async () => 1);

      expectTypeOf($one).toExtend<Plan<void, number, 'async'>>();
      expectTypeOf($one).not.toExtend<Plan<void, number, 'sync'>>();
      expectTypeOf(effects.use($one)).toEqualTypeOf<Promise<number>>();
    });

    it('produces the value it paired with a teardown', () => {
      const effects = createTestController();
      const $socket = task(() => withTeardown('socket', () => {}));

      expectTypeOf($socket).toExtend<Plan<void, string, 'sync'>>();
      expectTypeOf(effects.use($socket)).toEqualTypeOf<string>();
    });

    it('is either when its teardown takes time', () => {
      const effects = createTestController();
      const $socket = task(() => withTeardown('socket', async () => {}));

      expectTypeOf($socket).not.toExtend<Plan<void, string, 'sync'>>();
      expectTypeOf($socket).not.toExtend<Plan<void, string, 'async'>>();
      expectTypeOf(effects.use($socket)).toEqualTypeOf<
        string | Promise<string>
      >();
    });

    it('is either when the work may return either', () => {
      const effects = createTestController();
      const $one = task((): number | Promise<number> => 1);

      expectTypeOf($one).not.toExtend<Plan<void, number, 'sync'>>();
      expectTypeOf(effects.use($one)).toEqualTypeOf<number | Promise<number>>();
    });
  });
});
