import { createSignal, Errored, flush, Show, type Accessor } from 'solid-js';
import { render, type JSX } from '@solidjs/web';
import { constant, reactive, seq, task, withTeardown } from '../../index';
import { EffectsRoot, useValue } from '../index';

/** Render into a detached element. Returns it with a way to unmount. */
const mount = (view: () => JSX.Element): [HTMLElement, () => void] => {
  const root = document.createElement('div');
  return [root, render(view, root)];
};

describe('useValue', () => {
  it('reads a sync plan during render', () => {
    const $greeting = seq([constant('hello'), task((it: string) => `${it}!`)]);
    const Greeting = () => {
      const greeting = useValue($greeting);
      return <p>{greeting()}</p>;
    };

    const [root] = mount(() => (
      <EffectsRoot>
        <Greeting />
      </EffectsRoot>
    ));

    expect(root.innerHTML).toBe('<p>hello!</p>');
  });

  it('gives every component the same node', () => {
    const connect = vi.fn(() => 'socket');
    const $socket = task(connect);
    const Reader = () => {
      const socket = useValue($socket);
      return <p>{socket()}</p>;
    };

    const [root] = mount(() => (
      <EffectsRoot>
        <Reader />
        <Reader />
      </EffectsRoot>
    ));

    expect(root.innerHTML).toBe('<p>socket</p><p>socket</p>');
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it('gives each root a graph of its own', () => {
    const connect = vi.fn(() => 'socket');
    const $socket = task(connect);
    const Reader = () => {
      const socket = useValue($socket);
      return <p>{socket()}</p>;
    };
    const App = () => (
      <EffectsRoot>
        <Reader />
      </EffectsRoot>
    );

    mount(() => <App />);
    mount(() => <App />);

    expect(connect).toHaveBeenCalledTimes(2);
  });

  it('fails outside a root', () => {
    const Reader = () => {
      const socket = useValue(constant('socket'));
      return <p>{socket()}</p>;
    };

    const [root] = mount(() => (
      <Errored fallback={(error) => <p>{String(error())}</p>}>
        <Reader />
      </Errored>
    ));

    expect(root.innerHTML).toContain('Context has no provider');
  });

  describe('lifetime', () => {
    it('holds the plan while mounted, and releases it after', async () => {
      const close = vi.fn(() => {});
      const $socket = task(() => withTeardown('socket', close));
      const Reader = () => {
        const socket = useValue($socket);
        return <p>{socket()}</p>;
      };

      const [, unmount] = mount(() => (
        <EffectsRoot>
          <Reader />
        </EffectsRoot>
      ));

      expect(close).not.toHaveBeenCalled();

      unmount();
      expect(close).toHaveBeenCalledTimes(1);
    });

    it('holds the plan even when the value is never read', () => {
      const connect = vi.fn(() => 'socket');
      const $socket = task(connect);
      const Holder = () => {
        useValue($socket);
        return <p>held</p>;
      };

      mount(() => (
        <EffectsRoot>
          <Holder />
        </EffectsRoot>
      ));

      expect(connect).toHaveBeenCalledTimes(1);
    });

    it('keeps the plan while another component still reads it', async () => {
      const close = vi.fn(() => {});
      const $socket = task(() => withTeardown('socket', close));
      const Reader = () => {
        const socket = useValue($socket);
        return <p>{socket()}</p>;
      };
      const [shown, setShown] = createSignal(true);

      mount(() => (
        <EffectsRoot>
          <Reader />
          <Show when={shown()}>
            <Reader />
          </Show>
        </EffectsRoot>
      ));

      setShown(false);
      flush();

      expect(close).not.toHaveBeenCalled();
    });

    it('hands the plan from one view to the view replacing it', async () => {
      const close = vi.fn(() => {});
      const connect = vi.fn(() => withTeardown('socket', close));
      const $socket = task(connect);
      const Chat = () => {
        const socket = useValue($socket);
        return <p>chat on {socket()}</p>;
      };
      const Presence = () => {
        const socket = useValue($socket);
        return <p>presence on {socket()}</p>;
      };
      const [chatting, setChatting] = createSignal(true);

      const [root] = mount(() => (
        <EffectsRoot>
          <Show when={chatting()} fallback={<Presence />}>
            <Chat />
          </Show>
        </EffectsRoot>
      ));

      setChatting(false);
      flush();

      expect(root.innerHTML).toBe('<p>presence on socket</p>');
      expect(connect).toHaveBeenCalledTimes(1);
      expect(close).not.toHaveBeenCalled();
    });
  });

  describe('failure', () => {
    it('takes a failed plan to the nearest error boundary', () => {
      const $socket = task((): string => {
        throw new Error('refused');
      });
      const Reader = () => {
        const socket = useValue($socket);
        return <p>{socket()}</p>;
      };

      const [root] = mount(() => (
        <EffectsRoot>
          <Errored fallback={(error) => <p>{String(error())}</p>}>
            <Reader />
          </Errored>
        </EffectsRoot>
      ));

      expect(root.innerHTML).toBe('<p>Error: refused</p>');
    });

    it('leaves a failed plan alone when the value is never read', () => {
      const $socket = task((): string => {
        throw new Error('refused');
      });
      const Holder = () => {
        useValue($socket);
        return <p>held</p>;
      };

      const [root] = mount(() => (
        <EffectsRoot>
          <Errored fallback={(error) => <p>{String(error())}</p>}>
            <Holder />
          </Errored>
        </EffectsRoot>
      ));

      expect(root.innerHTML).toBe('<p>held</p>');
    });

    it('tries a failed plan again on reset', () => {
      const connect = vi
        .fn(() => 'socket')
        .mockImplementationOnce(() => {
          throw new Error('refused');
        });
      const $socket = task(connect);
      const Reader = () => {
        const socket = useValue($socket);
        return <p>{socket()}</p>;
      };

      const [root] = mount(() => (
        <EffectsRoot>
          <Errored
            fallback={(error, reset) => (
              <button onClick={reset}>{String(error())}</button>
            )}
          >
            <Reader />
          </Errored>
        </EffectsRoot>
      ));

      root.querySelector('button')?.click();
      flush();

      expect(root.innerHTML).toBe('<p>socket</p>');
      expect(connect).toHaveBeenCalledTimes(2);
    });

    it('shows one failure under every boundary that reads it', () => {
      const connect = vi.fn((): string => {
        throw new Error('refused');
      });
      const $socket = task(connect);
      const Reader = () => {
        const socket = useValue($socket);
        return <p>{socket()}</p>;
      };
      const Guarded = () => (
        <Errored fallback={(error) => <p>{String(error())}</p>}>
          <Reader />
        </Errored>
      );

      const [root] = mount(() => (
        <EffectsRoot>
          <Guarded />
          <Guarded />
        </EffectsRoot>
      ));

      expect(root.innerHTML).toBe('<p>Error: refused</p><p>Error: refused</p>');
      expect(connect).toHaveBeenCalledTimes(1);
    });

    it('gives up its hold when the plan failed', async () => {
      const close = vi.fn(() => {});
      const $socket = task(() => withTeardown('socket', close));
      const $chat = seq([
        $socket,
        task((socket: string): string => {
          throw new Error(`no channel on ${socket}`);
        }),
      ]);
      const Reader = () => {
        const chat = useValue($chat);
        return <p>{chat()}</p>;
      };

      const [, unmount] = mount(() => (
        <EffectsRoot>
          <Errored fallback={(error) => <p>{String(error())}</p>}>
            <Reader />
          </Errored>
        </EffectsRoot>
      ));

      unmount();
      expect(close).toHaveBeenCalledTimes(1);
    });
  });

  describe('reactive value', () => {
    it('reads the value itself, and follows its changes', () => {
      const [count, setCount] = createSignal(1);
      const $count = task(() => reactive(count));
      const Count = () => {
        const current = useValue($count);
        return <p>{current()}</p>;
      };

      const [root] = mount(() => (
        <EffectsRoot>
          <Count />
        </EffectsRoot>
      ));

      expect(root.innerHTML).toBe('<p>1</p>');

      setCount(2);
      flush();

      expect(root.innerHTML).toBe('<p>2</p>');
    });

    it('produces the plan once, however often the value changes', () => {
      const [count, setCount] = createSignal(1);
      const produce = vi.fn(() => reactive(count));
      const $count = task(produce);
      const Count = () => {
        const current = useValue($count);
        return <p>{current()}</p>;
      };

      mount(() => (
        <EffectsRoot>
          <Count />
        </EffectsRoot>
      ));
      setCount(2);
      flush();

      expect(produce).toHaveBeenCalledTimes(1);
    });
  });

  describe('a plan that depends on a reactive value', () => {
    it('does not follow the value it read while it was produced', () => {
      const [count, setCount] = createSignal(1);
      const double = vi.fn((given: () => number) => given() * 2);
      const $doubled = seq([task(() => reactive(count)), task(double)]);
      const Doubled = () => {
        const doubled = useValue($doubled);
        return <p>{doubled()}</p>;
      };

      const [root] = mount(() => (
        <EffectsRoot>
          <Doubled />
        </EffectsRoot>
      ));
      setCount(2);
      flush();

      expect(root.innerHTML).toBe('<p>2</p>');
      expect(double).toHaveBeenCalledTimes(1);
    });
  });

  describe('a reactive value built on another', () => {
    it('follows the one it was built on', () => {
      const [count, setCount] = createSignal(1);
      const $doubled = seq([
        task(() => reactive(count)),
        task((given: () => number) => reactive(() => given() * 2)),
      ]);
      const Doubled = () => {
        const doubled = useValue($doubled);
        return <p>{doubled()}</p>;
      };

      const [root] = mount(() => (
        <EffectsRoot>
          <Doubled />
        </EffectsRoot>
      ));

      expect(root.innerHTML).toBe('<p>2</p>');

      setCount(2);
      flush();

      expect(root.innerHTML).toBe('<p>4</p>');
    });
  });

  describe('a task that reads a signal', () => {
    it('is not run again when the signal changes', () => {
      const [name, setName] = createSignal('first');

      // A task is not a tracked scope, which is what this checks.
      // eslint-disable-next-line solid/reactivity
      const produce = vi.fn(() => name());
      const $name = task(produce);
      const Name = () => {
        const current = useValue($name);
        return <p>{current()}</p>;
      };

      const [root] = mount(() => (
        <EffectsRoot>
          <Name />
        </EffectsRoot>
      ));
      setName('second');
      flush();

      expect(root.innerHTML).toBe('<p>first</p>');
      expect(produce).toHaveBeenCalledTimes(1);
    });
  });

  describe('types', () => {
    it('returns an accessor of the value', () => {
      const read = () => useValue(task(() => 1));

      expectTypeOf(read).returns.toEqualTypeOf<Accessor<number>>();
    });

    it('returns an accessor of the value inside a reactive one', () => {
      const read = () => useValue(task(() => reactive(() => 1)));

      expectTypeOf(read).returns.toEqualTypeOf<Accessor<number>>();
    });

    it('rejects a plan that may wait', () => {
      const $later = task(async () => 1);

      // @ts-expect-error An async plan has no value to read during render.
      const read = () => useValue($later);

      expectTypeOf(read).toBeFunction();
    });

    it('rejects a plan that still needs an input', () => {
      const $double = task((input: number) => input * 2);

      // @ts-expect-error Nothing supplies the number.
      const read = () => useValue($double);

      expectTypeOf(read).toBeFunction();
    });
  });
});
