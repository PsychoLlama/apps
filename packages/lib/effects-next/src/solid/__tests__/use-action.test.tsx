import { createSignal, flush, Show } from 'solid-js';
import { render, type JSX } from '@solidjs/web';
import { task, withTeardown } from '../../index';
import { EffectsRoot, useAction, useValue } from '../index';

/** Render into a detached element. Returns it with a way to unmount. */
const mount = (view: () => JSX.Element): [HTMLElement, () => void] => {
  const root = document.createElement('div');
  return [root, render(view, root)];
};

/**
 * Render a component that gets an action for `plan`, and return the
 * action, as an event handler would have it.
 */
const obtain = <Args extends unknown[], Result>(
  plan: Parameters<typeof useAction<Args, Result>>[0],
  beside?: () => JSX.Element,
): ((...args: Args) => Promise<Awaited<Result>>) => {
  let obtained!: (...args: Args) => Promise<Awaited<Result>>;
  const Control = () => {
    obtained = useAction(plan);
    return <button>send</button>;
  };

  mount(() => (
    <EffectsRoot>
      <Control />
      {beside?.()}
    </EffectsRoot>
  ));

  return obtained;
};

describe('useAction', () => {
  it('calls what the plan produced, with the arguments given', async () => {
    const $send = task(() => (text: string, times: number) => {
      return text.repeat(times);
    });

    const send = obtain($send);

    await expect(send('ab', 2)).resolves.toBe('abab');
  });

  it('waits for a function that waits', async () => {
    const $send = task(() => (text: string) => Promise.resolve(`sent ${text}`));

    const send = obtain($send);

    await expect(send('hello')).resolves.toBe('sent hello');
  });

  it('waits for a plan that waits', async () => {
    const $send = task(() => Promise.resolve((text: string) => `sent ${text}`));

    const send = obtain($send);

    await expect(send('hello')).resolves.toBe('sent hello');
  });

  describe('lifetime', () => {
    it('requests nothing until it is called', () => {
      const connect = vi.fn(() => () => 'sent');
      const $send = task(connect);

      obtain($send);

      expect(connect).not.toHaveBeenCalled();
    });

    it('releases the plan once the call has settled', async () => {
      const sending = Promise.withResolvers<string>();
      const close = vi.fn();
      const $send = task(() => withTeardown(() => sending.promise, close));

      const send = obtain($send);
      const sent = send();
      expect(close).not.toHaveBeenCalled();

      sending.resolve('sent');
      await sent;

      expect(close).toHaveBeenCalledTimes(1);
    });

    it('acts on what the rest of the tree holds', async () => {
      const connect = vi.fn(() => ({ id: 'socket' }));
      const $socket = task(connect);
      const Reader = () => {
        const socket = useValue($socket);
        return <p>{socket().id}</p>;
      };
      const $send = task(() => () => 'sent');

      const send = obtain($send, () => <Reader />);
      await send();

      expect(connect).toHaveBeenCalledTimes(1);
    });

    it('never keeps what an earlier call acted on', async () => {
      let made = 0;
      const $send = task(() => {
        const id = ++made;
        return withTeardown(
          () => id,
          () => {},
        );
      });

      const send = obtain($send);

      await expect(send()).resolves.toBe(1);
      await expect(send()).resolves.toBe(2);
    });

    it('shares what a mounted component holds, and follows it', async () => {
      let made = 0;
      const $send = task(() => {
        const id = ++made;
        return withTeardown(
          () => id,
          () => {},
        );
      });
      const [held, setHeld] = createSignal(true);
      const Holder = () => {
        useValue($send);
        return <p>held</p>;
      };

      const send = obtain($send, () => (
        <Show when={held()}>
          <Holder />
        </Show>
      ));

      await expect(send()).resolves.toBe(1);
      await expect(send()).resolves.toBe(1);

      setHeld(false);
      flush();

      await expect(send()).resolves.toBe(2);
    });
  });

  describe('failure', () => {
    it('rejects when the plan failed', async () => {
      const $send = task((): (() => string) => {
        throw new Error('refused');
      });

      const send = obtain($send);

      await expect(send()).rejects.toThrow('refused');
    });

    it('rejects when the function failed, and still releases', async () => {
      const close = vi.fn();
      const $send = task(() =>
        withTeardown((): string => {
          throw new Error('dropped');
        }, close),
      );

      const send = obtain($send);

      await expect(send()).rejects.toThrow('dropped');
      expect(close).toHaveBeenCalledTimes(1);
    });
  });
});
