import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { createTestController } from '@lib/effects-next/testing';
import { COLOR_SCHEME_STORAGE_KEY } from '@lib/theme';
import { AppearanceToggle } from '../appearance-toggle';

// jsdom has no `matchMedia`. This one reports the given OS preference.
const stubSystem = (scheme: 'light' | 'dark') => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() =>
      Object.assign(new EventTarget(), { matches: scheme === 'dark' }),
    ),
  );
};

// Mount the toggle the way a page does, on a graph the test owns.
const mount = (effects: ReturnType<typeof createTestController>) => {
  const Effects = effects.createRenderContext();

  return render(() => (
    <Effects>
      <AppearanceToggle />
    </Effects>
  ));
};

const stored = () => localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);

/** Let queued tasks run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AppearanceToggle', () => {
  it('switches away from the scheme the system shows', async () => {
    const user = userEvent.setup();
    stubSystem('light');
    await using effects = createTestController();
    const { unmount } = mount(effects);

    await user.click(screen.getByTestId('appearance-toggle'));

    await vi.waitFor(() => expect(stored()).toBe('dark'));
    unmount();
  });

  it('goes back to following the system when a flip lands on it', async () => {
    const user = userEvent.setup();
    stubSystem('light');
    localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, 'dark');
    await using effects = createTestController();
    const { unmount } = mount(effects);

    // Once the stored scheme has been read.
    await settle();
    await user.click(screen.getByTestId('appearance-toggle'));

    await vi.waitFor(() => expect(stored()).toBeNull());
    unmount();
  });
});
