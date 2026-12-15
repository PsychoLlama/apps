import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { createTestController } from '@lib/effects-next/testing';
import { COLOR_SCHEME_STORAGE_KEY } from '@lib/theme';
import { AppearanceSettings } from '../appearance-settings';

// Mount the section the way a page does, on a graph the test owns.
const mount = (effects: ReturnType<typeof createTestController>) => {
  const Effects = effects.createRenderContext();

  return render(() => (
    <Effects>
      <AppearanceSettings />
    </Effects>
  ));
};

const option = (id: string) =>
  screen.getByTestId<HTMLInputElement>(`appearance-picker-${id}`);

beforeEach(() => {
  localStorage.clear();
});

describe('AppearanceSettings', () => {
  it("selects 'system' when nothing is stored", async () => {
    await using effects = createTestController();
    const { unmount } = mount(effects);

    await vi.waitFor(() => expect(option('system')).toBeChecked());
    unmount();
  });

  it('selects the stored choice', async () => {
    localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, 'dark');
    await using effects = createTestController();
    const { unmount } = mount(effects);

    await vi.waitFor(() => expect(option('dark')).toBeChecked());
    unmount();
  });

  it('stores the choice picked', async () => {
    const user = userEvent.setup();
    await using effects = createTestController();
    const { unmount } = mount(effects);
    await vi.waitFor(() => expect(option('system')).toBeChecked());

    await user.click(option('dark'));

    await vi.waitFor(() => expect(option('dark')).toBeChecked());
    expect(localStorage.getItem(COLOR_SCHEME_STORAGE_KEY)).toBe('dark');
    unmount();
  });

  it("offers a reset only away from 'system'", async () => {
    const user = userEvent.setup();
    localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, 'dark');
    await using effects = createTestController();
    const { unmount } = mount(effects);
    const reset = await screen.findByTestId('appearance-picker-reset');
    expect(reset).toBeEnabled();

    await user.click(reset);

    await vi.waitFor(() => expect(option('system')).toBeChecked());
    expect(reset).toBeDisabled();
    expect(localStorage.getItem(COLOR_SCHEME_STORAGE_KEY)).toBeNull();
    unmount();
  });
});
