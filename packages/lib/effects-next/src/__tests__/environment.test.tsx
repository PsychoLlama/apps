import { createSignal, flush, untrack } from 'solid-js';
import { render } from '@solidjs/web';

// Guards the test setup, not the library: every other test assumes it.
// TODO: Delete once the package has real tests. They cover the same ground.
describe('test environment', () => {
  it('runs the Solid 2 client build', () => {
    const [count, setCount] = createSignal(0);
    setCount(1);

    // The server build applies writes at once. Only the client defers.
    expect(untrack(count)).toBe(0);
    flush();
    expect(untrack(count)).toBe(1);
  });

  it('compiles JSX against the Solid 2 renderer', () => {
    const root = document.createElement('div');
    const [name, setName] = createSignal('one');
    const dispose = render(() => <p>{name()}</p>, root);
    expect(root.innerHTML).toBe('<p>one</p>');

    setName('two');
    flush();
    expect(root.innerHTML).toBe('<p>two</p>');
    dispose();
  });
});
