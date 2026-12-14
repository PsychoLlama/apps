import { flush } from 'solid-js';
import { render, type JSX } from '@solidjs/web';
import { EffectsRoot, useAction, useValue } from '@lib/effects-next/solid';
import { defineCell, defineCommand, defineStore } from '../index';

/** What the store under test holds. */
interface State {
  /** Everything sent so far, oldest first. */
  messages: string[];
}

/** Render into a detached element. Returns it with a way to unmount. */
const mount = (view: () => JSX.Element): [HTMLElement, () => void] => {
  const root = document.createElement('div');
  return [root, render(view, root)];
};

describe('state in components', () => {
  it('reads a cell as its value, and follows a command', async () => {
    const $count = defineCell(() => 0);
    const $increment = defineCommand([$count], ([, setCount]) => () => {
      setCount((count) => count + 1);
    });
    const Counter = () => {
      const count = useValue($count);
      const increment = useAction($increment);

      return <button onClick={() => void increment()}>{count()}</button>;
    };

    const [root, unmount] = mount(() => (
      <EffectsRoot>
        <Counter />
      </EffectsRoot>
    ));
    const button = root.querySelector('button');

    button?.click();
    await Promise.resolve();
    flush();

    expect(button?.textContent).toBe('1');
    unmount();
  });

  it('reads a store, and follows a command', async () => {
    const $store = defineStore<State>(() => ({ messages: [] }));
    const $send = defineCommand([$store], ([, write]) => (message: string) => {
      write((state) => {
        state.messages.push(message);
      });
    });
    const Log = () => {
      const store = useValue($store);
      const send = useAction($send);

      return (
        <button onClick={() => void send('hello')}>
          {store().messages.join(', ')}
        </button>
      );
    };

    const [root, unmount] = mount(() => (
      <EffectsRoot>
        <Log />
      </EffectsRoot>
    ));
    const button = root.querySelector('button');

    button?.click();
    button?.click();
    await Promise.resolve();
    flush();

    expect(button?.textContent).toBe('hello, hello');
    unmount();
  });
});
