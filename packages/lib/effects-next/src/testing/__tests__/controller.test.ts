import { task, withTeardown } from '../../index';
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
});
