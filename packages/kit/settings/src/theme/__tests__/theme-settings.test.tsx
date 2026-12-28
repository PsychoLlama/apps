import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { createTestController } from '@lib/effects/testing';
import { DEFAULT_THEME_ID, THEMES, THEME_STORAGE_KEY } from '@lib/theme';
import { ThemeSettings } from '../theme-settings';

// Mount the section the way a page does, on a graph the test owns.
const mount = (effects: ReturnType<typeof createTestController>) => {
  const Effects = effects.createRenderContext();

  return render(() => (
    <Effects>
      <ThemeSettings />
    </Effects>
  ));
};

const picker = () => screen.getByTestId('theme-picker');

const labelOf = (id: string) => THEMES.find((theme) => theme.id === id)!.label;

beforeEach(() => {
  localStorage.clear();
});

describe('ThemeSettings', () => {
  it('selects the default theme when none is stored', async () => {
    await using effects = createTestController();
    const { unmount } = mount(effects);

    await vi.waitFor(() =>
      expect(picker()).toHaveTextContent(labelOf(DEFAULT_THEME_ID)),
    );
    unmount();
  });

  it('selects the stored theme', async () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'jade');
    await using effects = createTestController();
    const { unmount } = mount(effects);

    await vi.waitFor(() => expect(picker()).toHaveTextContent(labelOf('jade')));
    unmount();
  });

  it('stores the theme picked', async () => {
    const user = userEvent.setup();
    await using effects = createTestController();
    const { unmount } = mount(effects);
    await vi.waitFor(() =>
      expect(picker()).toHaveTextContent(labelOf(DEFAULT_THEME_ID)),
    );

    await user.click(picker());
    await user.click(screen.getByTestId('theme-picker-list-jade'));

    await vi.waitFor(() => expect(picker()).toHaveTextContent(labelOf('jade')));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('jade');
    unmount();
  });

  it('offers a reset only away from the default', async () => {
    const user = userEvent.setup();
    localStorage.setItem(THEME_STORAGE_KEY, 'jade');
    await using effects = createTestController();
    const { unmount } = mount(effects);
    const reset = await screen.findByTestId('theme-picker-reset');
    expect(reset).toBeEnabled();

    await user.click(reset);

    await vi.waitFor(() =>
      expect(picker()).toHaveTextContent(labelOf(DEFAULT_THEME_ID)),
    );
    expect(reset).toBeDisabled();
    unmount();
  });
});
