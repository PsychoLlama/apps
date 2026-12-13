import { createSignal, Errored, flush, Show, type Accessor } from 'solid-js';
import { render, type JSX } from '@solidjs/web';
import { task, TeardownError, withTeardown } from '../../index';
import { EffectsRoot, ErrorBoundary, useValue } from '../index';

/** Render into a detached element. Returns it with a way to unmount. */
const mount = (view: () => JSX.Element): [HTMLElement, () => void] => {
  const root = document.createElement('div');
  return [root, render(view, root)];
};

/** Let a failed teardown be delivered, and the tree react to it. */
const delivered = async (): Promise<void> => {
  flush();
  await Promise.resolve();
  flush();
};

/** A fallback that names the boundary and what it caught. */
const says =
  (name: string) =>
  (error: Accessor<unknown>): JSX.Element => (
    <p>{`${name}: ${String(error())}`}</p>
  );

/** A plan whose teardown fails, and a component that holds it. */
const createStuck = (message = 'stuck') => {
  const error = new Error(message);
  const $socket = task(() =>
    withTeardown('socket', (): void => {
      throw error;
    }),
  );

  const Holder = () => {
    const socket = useValue($socket);
    return <p>{socket()}</p>;
  };

  return { error, Holder };
};

describe('ErrorBoundary', () => {
  it('catches a failure read beneath it, as Errored does', () => {
    const $socket = task((): string => {
      throw new Error('refused');
    });
    const Reader = () => {
      const socket = useValue($socket);
      return <p>{socket()}</p>;
    };

    const [root] = mount(() => (
      <EffectsRoot>
        <ErrorBoundary fallback={says('caught')}>
          <Reader />
        </ErrorBoundary>
      </EffectsRoot>
    ));

    expect(root.innerHTML).toBe('<p>caught: Error: refused</p>');
  });

  it('tries the children again on reset', () => {
    const connect = vi
      .fn(() => 'connected')
      .mockImplementationOnce(() => {
        throw new Error('refused');
      });
    const Flaky = () => <p>{connect()}</p>;

    const [root] = mount(() => (
      <EffectsRoot>
        <ErrorBoundary
          fallback={(error, reset) => (
            <button onClick={reset}>{String(error())}</button>
          )}
        >
          <Flaky />
        </ErrorBoundary>
      </EffectsRoot>
    ));

    root.querySelector('button')?.click();
    flush();

    expect(root.innerHTML).toBe('<p>connected</p>');
  });

  describe('teardown failure', () => {
    it('reaches the boundary nearest the component that released it', async () => {
      const { Holder } = createStuck();
      const [held, setHeld] = createSignal(true);

      const [root] = mount(() => (
        <EffectsRoot>
          <ErrorBoundary fallback={says('outer')}>
            <ErrorBoundary fallback={says('inner')}>
              <Show when={held()} fallback={<p>released</p>}>
                <Holder />
              </Show>
            </ErrorBoundary>
            <p>sibling</p>
          </ErrorBoundary>
        </EffectsRoot>
      ));

      setHeld(false);
      await delivered();

      expect(root.innerHTML).toBe(
        '<p>inner: TeardownError: A teardown failed.</p><p>sibling</p>',
      );
    });

    it('carries the cause', async () => {
      const { error, Holder } = createStuck();
      const [held, setHeld] = createSignal(true);
      const caught = vi.fn((failure: Accessor<unknown>) => (
        <p>{String(failure())}</p>
      ));

      mount(() => (
        <EffectsRoot>
          <ErrorBoundary fallback={caught}>
            <Show when={held()}>
              <Holder />
            </Show>
          </ErrorBoundary>
        </EffectsRoot>
      ));

      setHeld(false);
      await delivered();

      const failure = caught.mock.lastCall?.[0]();
      expect(failure).toBeInstanceOf(TeardownError);
      expect(failure).toHaveProperty('cause', error);
    });

    it('goes to the next boundary out when the nearest has gone', async () => {
      const { Holder } = createStuck();
      const [held, setHeld] = createSignal(true);

      const [root] = mount(() => (
        <EffectsRoot>
          <ErrorBoundary fallback={says('outer')}>
            <Show when={held()} fallback={<p>released</p>}>
              <ErrorBoundary fallback={says('inner')}>
                <Holder />
              </ErrorBoundary>
            </Show>
          </ErrorBoundary>
        </EffectsRoot>
      ));

      setHeld(false);
      await delivered();

      expect(root.innerHTML).toBe(
        '<p>outer: TeardownError: A teardown failed.</p>',
      );
    });

    it('passes a plain Errored on its way out', async () => {
      const { Holder } = createStuck();
      const [held, setHeld] = createSignal(true);

      const [root] = mount(() => (
        <EffectsRoot>
          <ErrorBoundary fallback={says('ours')}>
            <Errored fallback={says('plain')}>
              <Show when={held()} fallback={<p>released</p>}>
                <Holder />
              </Show>
            </Errored>
          </ErrorBoundary>
        </EffectsRoot>
      ));

      setHeld(false);
      await delivered();

      expect(root.innerHTML).toBe(
        '<p>ours: TeardownError: A teardown failed.</p>',
      );
    });

    it('surfaces at the root when no boundary is beneath it', async () => {
      const { Holder } = createStuck();
      const [held, setHeld] = createSignal(true);

      const [root] = mount(() => (
        <Errored fallback={says('above the root')}>
          <EffectsRoot>
            <Show when={held()} fallback={<p>released</p>}>
              <Holder />
            </Show>
          </EffectsRoot>
        </Errored>
      ));

      setHeld(false);
      await delivered();

      expect(root.innerHTML).toBe(
        '<p>above the root: TeardownError: A teardown failed.</p>',
      );
    });

    it('replaces a failure the boundary is already showing', async () => {
      const first = createStuck('first');
      const second = createStuck('second');
      const [firstHeld, setFirstHeld] = createSignal(true);
      const [secondHeld, setSecondHeld] = createSignal(true);

      const [root] = mount(() => (
        <EffectsRoot>
          <ErrorBoundary
            fallback={(error) => (
              <p>{String((error() as TeardownError).cause)}</p>
            )}
          >
            <Show when={firstHeld()}>
              <first.Holder />
            </Show>
            <Show when={secondHeld()}>
              <second.Holder />
            </Show>
          </ErrorBoundary>
        </EffectsRoot>
      ));

      setFirstHeld(false);
      await delivered();
      expect(root.innerHTML).toBe('<p>Error: first</p>');

      setSecondHeld(false);
      await delivered();
      expect(root.innerHTML).toBe('<p>Error: second</p>');
    });

    it('is forgotten on reset', async () => {
      const { Holder } = createStuck();
      const [held, setHeld] = createSignal(true);

      const [root] = mount(() => (
        <EffectsRoot>
          <ErrorBoundary
            fallback={(error, reset) => (
              <button onClick={reset}>{String(error())}</button>
            )}
          >
            <Show when={held()} fallback={<p>released</p>}>
              <Holder />
            </Show>
          </ErrorBoundary>
        </EffectsRoot>
      ));

      setHeld(false);
      await delivered();
      root.querySelector('button')?.click();
      flush();

      expect(root.innerHTML).toBe('<p>released</p>');
    });
  });
});
