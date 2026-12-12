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
});
