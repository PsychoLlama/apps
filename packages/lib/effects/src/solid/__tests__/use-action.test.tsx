import { createSignal, flush, Show } from 'solid-js';
import { render, type JSX } from '@solidjs/web';
import { task, withTeardown } from '../../index';
import {
  EffectsRoot,
  ErrorBoundary,
  useAction,
  useValue,
  type Action,
} from '../index';

/** Render into a detached element. Returns it with a way to unmount. */
const mount = (view: () => JSX.Element): [HTMLElement, () => void] => {
  const root = document.createElement('div');
  return [root, render(view, root)];
};

/** Let whatever is under way finish, and the page catch up with it. */
const settle = async (): Promise<void> => {
  flush();
  await new Promise((resolve) => setTimeout(resolve));
  flush();
};

/**
 * Render a component that gets an action for `plan` and shows whether
 * it is running. Returns the function, as an event handler would have
 * it, and the element rendered into.
 */
const obtain = <Args extends unknown[]>(
  plan: Parameters<typeof useAction<Args>>[0],
  beside?: () => JSX.Element,
): [run: Action<Args>[0], root: HTMLElement] => {
  let obtained!: Action<Args>[0];
  const Control = () => {
    const [run, running] = useAction(plan);
    obtained = run;
    return <button>{running() ? 'sending' : 'send'}</button>;
  };

  const [root] = mount(() => (
    <EffectsRoot>
      <ErrorBoundary fallback={(error) => <p>failed: {String(error())}</p>}>
        <Control />
        {beside?.()}
      </ErrorBoundary>
    </EffectsRoot>
  ));

  return [obtained, root];
};

describe('useAction', () => {
  it('calls what the plan produced, with the arguments given', () => {
    const sent = vi.fn();
    const $send = task(() => sent);

    const [send] = obtain($send);
    send('ab', 2);

    expect(sent).toHaveBeenCalledWith('ab', 2);
  });

  it('calls at once when the plan is ready', () => {
    const sent = vi.fn();
    const $send = task(() => sent);

    const [send] = obtain($send);
    send();

    expect(sent).toHaveBeenCalledTimes(1);
  });

  it('waits for a plan that waits', async () => {
    const sent = vi.fn();
    const $send = task(() => Promise.resolve(sent));

    const [send] = obtain($send);
    send('hello');
    expect(sent).not.toHaveBeenCalled();

    await settle();

    expect(sent).toHaveBeenCalledWith('hello');
  });

  it('returns nothing', () => {
    const $send = task(() => () => Promise.resolve('sent'));

    const [send] = obtain($send);

    expect(send()).toBeUndefined();
  });

  describe('running', () => {
    it('is true from a call until it settles', async () => {
      const sending = Promise.withResolvers<void>();
      const $send = task(() => () => sending.promise);

      const [send, root] = obtain($send);
      expect(root.textContent).toBe('send');

      send();
      flush();
      expect(root.textContent).toBe('sending');

      sending.resolve();
      await settle();
      expect(root.textContent).toBe('send');
    });

    it('stays true until the last overlapping call settles', async () => {
      const sending = [
        Promise.withResolvers<void>(),
        Promise.withResolvers<void>(),
      ];
      const $send = task(() => (index: number) => sending[index]?.promise);

      const [send, root] = obtain($send);
      send(0);
      send(1);

      sending[0]?.resolve();
      await settle();
      expect(root.textContent).toBe('sending');

      sending[1]?.resolve();
      await settle();
      expect(root.textContent).toBe('send');
    });

    it('shows what the function wrote before it settles', async () => {
      const sending = Promise.withResolvers<void>();
      const [progress, setProgress] = createSignal('idle');
      const $send = task(() => async () => {
        setProgress('started');
        await sending.promise;
        setProgress('done');
      });

      const [send, root] = obtain($send, () => <p>{progress()}</p>);
      send();
      flush();
      expect(root.textContent).toBe('sendingstarted');

      sending.resolve();
      await settle();
      expect(root.textContent).toBe('senddone');
    });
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

      const [send] = obtain($send);
      send();
      expect(close).not.toHaveBeenCalled();

      sending.resolve('sent');
      await settle();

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

      const [send] = obtain($send, () => <Reader />);
      send();
      await settle();

      expect(connect).toHaveBeenCalledTimes(1);
    });

    it('never keeps what an earlier call acted on', async () => {
      const seen: number[] = [];
      let made = 0;
      const $send = task(() => {
        const id = ++made;
        return withTeardown(
          () => seen.push(id),
          () => {},
        );
      });

      const [send] = obtain($send);
      send();
      await settle();
      send();
      await settle();

      expect(seen).toEqual([1, 2]);
    });

    it('shares what a mounted component holds, and follows it', async () => {
      const seen: number[] = [];
      let made = 0;
      const $send = task(() => {
        const id = ++made;
        return withTeardown(
          () => seen.push(id),
          () => {},
        );
      });
      const [held, setHeld] = createSignal(true);
      const Holder = () => {
        useValue($send);
        return <p>held</p>;
      };

      const [send] = obtain($send, () => (
        <Show when={held()}>
          <Holder />
        </Show>
      ));

      send();
      await settle();
      send();
      await settle();

      setHeld(false);
      flush();

      send();
      await settle();

      expect(seen).toEqual([1, 1, 2]);
    });
  });

  describe('failure', () => {
    it('reaches the error boundary when the plan failed', async () => {
      const $send = task((): (() => string) => {
        throw new Error('refused');
      });

      const [send, root] = obtain($send);
      send();
      await settle();

      expect(root.textContent).toBe('failed: Error: refused');
    });

    it('reaches the error boundary when the function failed', async () => {
      const close = vi.fn();
      const $send = task(() =>
        withTeardown((): Promise<string> => {
          return Promise.reject(new Error('dropped'));
        }, close),
      );

      const [send, root] = obtain($send);
      send();
      await settle();

      expect(root.textContent).toBe('failed: Error: dropped');
      expect(close).toHaveBeenCalledTimes(1);
    });
  });
});
