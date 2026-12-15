import { render } from '@solidjs/testing-library';
import NoScript from '../no-script';

describe('NoScript', () => {
  it('renders an empty <noscript> on the client', () => {
    // Solid leaves a `<noscript>`'s children out of what it builds in
    // the browser: with scripting on, nobody would see them. The
    // fallback itself is the server's to render.
    const { container } = render(() => (
      <NoScript>Turn on JavaScript.</NoScript>
    ));

    expect(container.querySelector('noscript')).toBeEmptyDOMElement();
  });
});
