import { flush } from 'solid-js';
import { render, type JSX } from '@solidjs/web';
import { task, TeardownError, withTeardown } from '../../index';
import { useClientValue, useValue } from '../../solid/index';
import { createTestController } from '../index';

/** Render into a detached element. Returns it with a way to unmount. */
const mount = (view: () => JSX.Element): [HTMLElement, () => void] => {
  const root = document.createElement('div');
  return [root, render(view, root)];
};

describe('createRenderContext', () => {
  it('shares what the test runs with the components under it', async () => {
    await using effects = createTestController();
    const connect = vi.fn(() => 'socket');
    const $socket = task(connect);
    const Socket = () => {
      const socket = useValue($socket);
      return <p>{socket()}</p>;
    };
    const Root = effects.createRenderContext();

    effects.run($socket);
    const [root, unmount] = mount(() => (
      <Root>
        <Socket />
      </Root>
    ));

    expect(root.innerHTML).toBe('<p>socket</p>');
    expect(connect).toHaveBeenCalledTimes(1);

    unmount();
  });

  it('gives the components the stand-ins put in place', async () => {
    await using effects = createTestController();
    const $socket = task(() => 'socket');
    const Socket = () => {
      const socket = useValue($socket);
      return <p>{socket()}</p>;
    };
    const Root = effects.createRenderContext();

    effects.replace(
      $socket,
      task(() => 'fake'),
    );
    const [root, unmount] = mount(() => (
      <Root>
        <Socket />
      </Root>
    ));

    expect(root.innerHTML).toBe('<p>fake</p>');

    unmount();
  });

  describe('teardown failure', () => {
    it('fails the disposal when the whole tree had unmounted', async () => {
      const effects = createTestController();
      const error = new Error('stuck');
      const $socket = task(() =>
        withTeardown('socket', (): void => {
          throw error;
        }),
      );
      const Socket = () => {
        const socket = useValue($socket);
        return <p>{socket()}</p>;
      };
      const Root = effects.createRenderContext();

      const [, unmount] = mount(() => (
        <Root>
          <Socket />
        </Root>
      ));
      unmount();
      flush();

      const disposed = effects[Symbol.asyncDispose]();

      await expect(disposed).rejects.toBeInstanceOf(TeardownError);
      await expect(disposed).rejects.toHaveProperty('cause', error);
    });

    it('waits for a teardown still running when it is disposed', async () => {
      const effects = createTestController();
      const closing = Promise.withResolvers<void>();
      const error = new Error('stuck');
      const $socket = task(() => withTeardown('socket', () => closing.promise));
      const Socket = () => {
        const socket = useClientValue($socket);
        return <p>{socket()}</p>;
      };
      const Root = effects.createRenderContext();

      const [, unmount] = mount(() => (
        <Root>
          <Socket />
        </Root>
      ));
      unmount();

      const disposed = effects[Symbol.asyncDispose]();
      closing.reject(error);

      await expect(disposed).rejects.toHaveProperty('cause', error);
    });
  });
});
