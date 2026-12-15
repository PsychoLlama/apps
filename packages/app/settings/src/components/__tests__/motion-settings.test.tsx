import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { createTestController } from '@lib/effects-next/testing';
import { MOTION_STORAGE_KEY } from '@lib/theme';
import { MotionSettings } from '../motion-settings';

// Mount the section the way a page does, on a graph the test owns.
const mount = (effects: ReturnType<typeof createTestController>) => {
  const Effects = effects.createRenderContext();

  return render(() => (
    <Effects>
      <MotionSettings />
    </Effects>
  ));
};

const option = (id: string) =>
  screen.getByTestId<HTMLInputElement>(`motion-picker-${id}`);

beforeEach(() => {
  localStorage.clear();
});

describe('MotionSettings', () => {
  it("selects 'system' when nothing is stored", async () => {
    await using effects = createTestController();
    const { unmount } = mount(effects);

    await vi.waitFor(() => expect(option('system')).toBeChecked());
    unmount();
  });

  it('selects the stored choice', async () => {
    localStorage.setItem(MOTION_STORAGE_KEY, 'reduce');
    await using effects = createTestController();
    const { unmount } = mount(effects);

    await vi.waitFor(() => expect(option('reduce')).toBeChecked());
    unmount();
  });

  it('stores the choice picked', async () => {
    const user = userEvent.setup();
    await using effects = createTestController();
    const { unmount } = mount(effects);
    await vi.waitFor(() => expect(option('system')).toBeChecked());

    await user.click(option('reduce'));

    await vi.waitFor(() => expect(option('reduce')).toBeChecked());
    expect(localStorage.getItem(MOTION_STORAGE_KEY)).toBe('reduce');
    unmount();
  });

  it("offers a reset only away from 'system'", async () => {
    const user = userEvent.setup();
    localStorage.setItem(MOTION_STORAGE_KEY, 'reduce');
    await using effects = createTestController();
    const { unmount } = mount(effects);
    const reset = await screen.findByTestId('motion-picker-reset');
    expect(reset).toBeEnabled();

    await user.click(reset);

    await vi.waitFor(() => expect(option('system')).toBeChecked());
    expect(reset).toBeDisabled();
    expect(localStorage.getItem(MOTION_STORAGE_KEY)).toBeNull();
    unmount();
  });
});
