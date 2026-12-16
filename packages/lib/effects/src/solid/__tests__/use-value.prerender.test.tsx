import { isServer, renderToString } from '@solidjs/web';
import { constant, seq, task, TeardownError, withTeardown } from '../../index';
import { EffectsRoot, useValue } from '../index';

describe('useValue in a prerender', () => {
  it('runs against the server build', () => {
    expect(isServer).toBe(true);
  });

  it('reads a sync plan into the markup', () => {
    const $greeting = seq([constant('hello'), task((it: string) => `${it}!`)]);
    const Greeting = () => {
      const greeting = useValue($greeting);
      return <p>{greeting()}</p>;
    };

    const html = renderToString(() => (
      <EffectsRoot>
        <Greeting />
      </EffectsRoot>
    ));

    expect(html).toContain('hello!');
  });

  it('gives each render a graph of its own', () => {
    const connect = vi.fn(() => 'socket');
    const $socket = task(connect);
    const Reader = () => {
      const socket = useValue($socket);
      return <p>{socket()}</p>;
    };
    const App = () => (
      <EffectsRoot>
        <Reader />
        <Reader />
      </EffectsRoot>
    );

    renderToString(() => <App />);
    renderToString(() => <App />);

    expect(connect).toHaveBeenCalledTimes(2);
  });

  it('releases what the render held once it is done', async () => {
    const close = vi.fn(() => {});
    const $socket = task(() => withTeardown('socket', close));
    const Reader = () => {
      const socket = useValue($socket);
      return <p>{socket()}</p>;
    };

    renderToString(() => (
      <EffectsRoot>
        <Reader />
      </EffectsRoot>
    ));

    expect(close).toHaveBeenCalledTimes(1);
  });

  it('fails when a teardown fails', () => {
    const error = new Error('stuck');
    const $socket = task(() =>
      withTeardown('socket', (): void => {
        throw error;
      }),
    );
    const Reader = () => {
      const socket = useValue($socket);
      return <p>{socket()}</p>;
    };

    const prerender = () =>
      renderToString(() => (
        <EffectsRoot>
          <Reader />
        </EffectsRoot>
      ));

    expect(prerender).toThrow(TeardownError);
    expect(prerender).toThrow(expect.objectContaining({ cause: error }));
  });

  it('renders when a plan it only holds has failed', () => {
    const $socket = task((): string => {
      throw new Error('refused');
    });
    const Holder = () => {
      useValue($socket);
      return <p>held</p>;
    };

    const prerender = () =>
      renderToString(() => (
        <EffectsRoot>
          <Holder />
        </EffectsRoot>
      ));

    expect(prerender()).toContain('held');
  });
});
