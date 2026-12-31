import { flush } from 'solid-js';
import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { createTestController } from '@lib/effects/testing';
import { $devtoolsOpen, $devtoolsOpened } from '../devtools';
import { Devtools } from '../devtools-window';

const mount = (effects: ReturnType<typeof createTestController>) => {
  const Effects = effects.createRenderContext();

  return render(() => (
    <Effects>
      <Devtools />
    </Effects>
  ));
};

beforeEach(() => {
  // jsdom's `<dialog>` cannot open as a modal.
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
});

describe('Devtools', () => {
  it('renders nothing until opened', async () => {
    await using effects = createTestController();
    const { unmount } = mount(effects);

    expect(screen.queryByTestId('devtools')).toBeNull();
    unmount();
  });

  it('shows the tools once opened', async () => {
    await using effects = createTestController();
    const { unmount } = mount(effects);

    effects.use($devtoolsOpened)();

    await screen.findByTestId('devtools-log-filter');
    expect(screen.getByTestId('devtools-log-delete')).toBeInTheDocument();
    unmount();
  });

  it('closes from its button', async () => {
    const user = userEvent.setup();
    await using effects = createTestController();
    const open = effects.use($devtoolsOpen);
    const { unmount } = mount(effects);
    effects.use($devtoolsOpened)();

    await user.click(await screen.findByTestId('devtools-close'));
    flush();

    expect(open()).toBe(false);
    unmount();
  });
});
