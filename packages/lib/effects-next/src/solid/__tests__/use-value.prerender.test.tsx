import { isServer, renderToString } from '@solidjs/web';
import { constant, seq, task, withTeardown } from '../../index';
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
});
