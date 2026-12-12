import { task, type Plan } from '../../index';
import { createTestController } from '../../testing';

describe('task', () => {
  it('produces a value', () => {
    const effects = createTestController();
    const $greeting = task(() => 'hello');

    expect(effects.run($greeting)).toBe('hello');
  });

  it('waits for work that takes time', async () => {
    const effects = createTestController();
    const $greeting = task(async () => 'hello');

    await expect(effects.run($greeting)).resolves.toBe('hello');
  });

  it('runs once however many ask', () => {
    const effects = createTestController();
    const connect = vi.fn(() => ({}));
    const $socket = task(connect);

    const first = effects.run($socket);
    const second = effects.run($socket);

    expect(second).toBe(first);
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it('is joined while still in flight', async () => {
    const effects = createTestController();
    const ready = Promise.withResolvers<object>();
    const start = vi.fn(() => ready.promise);
    const $worker = task(start);

    const first = effects.run($worker);
    const second = effects.run($worker);
    ready.resolve({});

    expect(await second).toBe(await first);
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('still returns a promise after work that took time', async () => {
    const effects = createTestController();
    const $greeting = task(async () => 'hello');
    await effects.run($greeting);

    const again = effects.run($greeting);

    expect(again).toBeInstanceOf(Promise);
    await expect(again).resolves.toBe('hello');
  });

  it('is a different task from one that reads the same', () => {
    const effects = createTestController();
    const $first = task(() => ({}));
    const $second = task(() => ({}));

    expect(effects.run($first)).not.toBe(effects.run($second));
  });

  it('is produced separately in each graph', () => {
    const $session = task(() => ({}));

    const first = createTestController().run($session);
    const second = createTestController().run($session);

    expect(second).not.toBe(first);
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
      expectTypeOf(effects.run($one)).toEqualTypeOf<number>();
    });

    it('is async when the work returns a promise', () => {
      const effects = createTestController();
      const $one = task(async () => 1);

      expectTypeOf($one).toExtend<Plan<void, number, 'async'>>();
      expectTypeOf($one).not.toExtend<Plan<void, number, 'sync'>>();
      expectTypeOf(effects.run($one)).toEqualTypeOf<Promise<number>>();
    });

    it('is either when the work may return either', () => {
      const effects = createTestController();
      const $one = task((): number | Promise<number> => 1);

      expectTypeOf($one).not.toExtend<Plan<void, number, 'sync'>>();
      expectTypeOf(effects.run($one)).toEqualTypeOf<number | Promise<number>>();
    });
  });
});
