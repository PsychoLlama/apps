import { task, TeardownError, withTeardown } from '../../index';
import { createComponentController, release, request } from '../controller';

describe('component controller', () => {
  describe('teardown failure with no error boundary left', () => {
    it('is thrown when nobody collects it', async () => {
      const controller = createComponentController();
      const closing = Promise.withResolvers<void>();
      const error = new Error('stuck');
      const $socket = task(() => withTeardown('socket', () => closing.promise));

      release(controller, request(controller, $socket), []);
      const [teardown] = controller.teardowns;
      closing.reject(error);

      await expect(teardown).rejects.toBeInstanceOf(TeardownError);
      await expect(teardown).rejects.toHaveProperty('cause', error);
    });

    it('is kept for whoever collects them', async () => {
      const controller = { ...createComponentController(), unclaimed: [] };
      const closing = Promise.withResolvers<void>();
      const error = new Error('stuck');
      const $socket = task(() => withTeardown('socket', () => closing.promise));

      release(controller, request(controller, $socket), []);
      const [teardown] = controller.teardowns;
      closing.reject(error);
      await teardown;

      expect(controller.unclaimed).toEqual([
        expect.objectContaining({ cause: error }),
      ]);
    });
  });
});
