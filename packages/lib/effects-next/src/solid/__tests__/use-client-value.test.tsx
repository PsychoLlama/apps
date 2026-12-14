import { createSignal, flush, Show, type Accessor } from 'solid-js';
import { render, type JSX } from '@solidjs/web';
import { reactive, task, withTeardown } from '../../index';
import { EffectsRoot, ErrorBoundary, useClientValue } from '../index';

/** Render into a detached element. Returns it with a way to unmount. */
const mount = (view: () => JSX.Element): [HTMLElement, () => void] => {
  const root = document.createElement('div');
  return [root, render(view, root)];
};

/** Let promises settle, and the tree react to them. */
const settled = async (): Promise<void> => {
  flush();
  await new Promise((resolve) => setTimeout(resolve));
  flush();
};

describe('useClientValue', () => {
  it('reads the value of a plan that does not wait', () => {
    const $width = task(() => 320);
    const Width = () => {
      const width = useClientValue($width);
      return <p>{width() ?? 'measuring'}</p>;
    };

    const [root] = mount(() => (
      <EffectsRoot>
        <Width />
      </EffectsRoot>
    ));

    expect(root.innerHTML).toBe('<p>320</p>');
  });

  it('reads the initial value until the value is in, then the value', async () => {
    const connecting = Promise.withResolvers<string>();
    const $socket = task(() => connecting.promise);
    const Socket = () => {
      const socket = useClientValue($socket, 'connecting');
      return <p>{socket()}</p>;
    };

    const [root] = mount(() => (
      <EffectsRoot>
        <Socket />
      </EffectsRoot>
    ));

    expect(root.innerHTML).toBe('<p>connecting</p>');

    connecting.resolve('socket');
    await settled();

    expect(root.innerHTML).toBe('<p>socket</p>');
  });

  it('shares the work with everything else that reads the plan', async () => {
    const connect = vi.fn(() => Promise.resolve('socket'));
    const $socket = task(connect);
    const Socket = () => {
      const socket = useClientValue($socket);
      return <p>{socket() ?? 'connecting'}</p>;
    };

    const [root] = mount(() => (
      <EffectsRoot>
        <Socket />
        <Socket />
      </EffectsRoot>
    ));

    await settled();

    expect(root.innerHTML).toBe('<p>socket</p><p>socket</p>');
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it('reads a reactive value itself, and follows its changes', async () => {
    const [count, setCount] = createSignal(1);
    const $count = task(() => Promise.resolve(reactive(count)));
    const Count = () => {
      const current = useClientValue($count, 'counting');
      return <p>{current()}</p>;
    };

    const [root] = mount(() => (
      <EffectsRoot>
        <Count />
      </EffectsRoot>
    ));

    expect(root.innerHTML).toBe('<p>counting</p>');

    await settled();
    expect(root.innerHTML).toBe('<p>1</p>');

    setCount(2);
    flush();
    expect(root.innerHTML).toBe('<p>2</p>');
  });

  describe('lifetime', () => {
    it('holds the plan while mounted, and releases it after', async () => {
      const close = vi.fn(() => Promise.resolve());
      const $socket = task(() => withTeardown('socket', close));
      const Socket = () => {
        const socket = useClientValue($socket);
        return <p>{socket()}</p>;
      };

      const [, unmount] = mount(() => (
        <EffectsRoot>
          <Socket />
        </EffectsRoot>
      ));

      expect(close).not.toHaveBeenCalled();

      unmount();
      expect(close).toHaveBeenCalledTimes(1);
    });
  });

  describe('failure', () => {
    it('takes a plan that fails later to the nearest error boundary', async () => {
      const connecting = Promise.withResolvers<string>();
      const $socket = task(() => connecting.promise);
      const Socket = () => {
        const socket = useClientValue($socket, 'connecting');
        return <p>{socket()}</p>;
      };

      const [root] = mount(() => (
        <EffectsRoot>
          <ErrorBoundary fallback={(error) => <p>{String(error())}</p>}>
            <Socket />
          </ErrorBoundary>
        </EffectsRoot>
      ));

      connecting.reject(new Error('refused'));
      await settled();

      expect(root.innerHTML).toBe('<p>Error: refused</p>');
    });

    it('leaves it alone when the value is never read', async () => {
      const connecting = Promise.withResolvers<string>();
      const $socket = task(() => connecting.promise);
      const Holder = () => {
        useClientValue($socket);
        return <p>held</p>;
      };

      const [root] = mount(() => (
        <EffectsRoot>
          <ErrorBoundary fallback={(error) => <p>{String(error())}</p>}>
            <Holder />
          </ErrorBoundary>
        </EffectsRoot>
      ));

      connecting.reject(new Error('refused'));
      await settled();

      expect(root.innerHTML).toBe('<p>held</p>');
    });

    it('takes a teardown that fails later to the nearest error boundary', async () => {
      const closing = Promise.withResolvers<void>();
      const $socket = task(() => withTeardown('socket', () => closing.promise));
      const Socket = () => {
        const socket = useClientValue($socket);
        return <p>{socket()}</p>;
      };
      const [held, setHeld] = createSignal(true);

      const [root] = mount(() => (
        <EffectsRoot>
          <ErrorBoundary fallback={(error) => <p>{String(error())}</p>}>
            <Show when={held()} fallback={<p>released</p>}>
              <Socket />
            </Show>
          </ErrorBoundary>
        </EffectsRoot>
      ));

      setHeld(false);
      flush();
      expect(root.innerHTML).toBe('<p>released</p>');

      closing.reject(new Error('stuck'));
      await settled();

      expect(root.innerHTML).toBe('<p>TeardownError: A teardown failed.</p>');
    });
  });

  describe('types', () => {
    it('reads the value or undefined without an initial value', () => {
      const read = () => useClientValue(task(async () => 1));

      expectTypeOf(read).returns.toEqualTypeOf<Accessor<number | undefined>>();
    });

    it('reads the value or the initial value given', () => {
      const read = () =>
        useClientValue(
          task(async () => 1),
          null,
        );

      expectTypeOf(read).returns.toEqualTypeOf<Accessor<number | null>>();
    });

    it('rejects a plan that still needs an input', () => {
      const $double = task((input: number) => input * 2);

      // @ts-expect-error Nothing supplies the number.
      const read = () => useClientValue($double);

      expectTypeOf(read).toBeFunction();
    });
  });
});
