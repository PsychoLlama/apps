import { renderToString } from '@solidjs/web';
import { task } from '../../index';
import { EffectsRoot, ErrorBoundary, useValue } from '../index';

describe('ErrorBoundary in a prerender', () => {
  it('fails the render in place of showing the fallback', () => {
    const error = new Error('refused');
    const $socket = task((): string => {
      throw error;
    });
    const Reader = () => {
      const socket = useValue($socket);
      return <p>{socket()}</p>;
    };

    const prerender = () =>
      renderToString(() => (
        <EffectsRoot>
          <ErrorBoundary fallback={() => <p>fallback</p>}>
            <Reader />
          </ErrorBoundary>
        </EffectsRoot>
      ));

    expect(prerender).toThrow(error);
  });

  it('fails under every boundary on the way out', () => {
    const error = new Error('refused');
    const Broken = () => {
      throw error;
    };

    const prerender = () =>
      renderToString(() => (
        <ErrorBoundary fallback={() => <p>outer</p>}>
          <ErrorBoundary fallback={() => <p>inner</p>}>
            <Broken />
          </ErrorBoundary>
        </ErrorBoundary>
      ));

    expect(prerender).toThrow(error);
  });

  it('renders the children when nothing fails', () => {
    const html = renderToString(() => (
      <ErrorBoundary fallback={() => <p>fallback</p>}>
        <p>fine</p>
      </ErrorBoundary>
    ));

    expect(html).toContain('fine');
  });
});
