import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { constant, type ValueOf } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import { $deleteLogs } from '../log-storage';
import { LogStorageSettings } from '../log-storage-settings';

const deleteLogs = vi.fn<ValueOf<typeof $deleteLogs>>();

// Mount the group the way a page does, on a graph the test owns.
const mount = (effects: ReturnType<typeof createTestController>) => {
  effects.replace($deleteLogs, constant(deleteLogs));
  const Effects = effects.createRenderContext();

  return render(() => (
    <Effects>
      <LogStorageSettings />
    </Effects>
  ));
};

beforeEach(() => {
  deleteLogs.mockReset();

  // jsdom's `<dialog>` cannot open as a modal.
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
});

describe('LogStorageSettings', () => {
  it('has nothing to export without a service worker', async () => {
    await using effects = createTestController();
    const { unmount } = mount(effects);

    expect(screen.getByTestId('advanced-log-export')).toBeDisabled();
    unmount();
  });

  it('deletes the logs', async () => {
    const user = userEvent.setup();
    await using effects = createTestController();
    const { unmount } = mount(effects);

    await user.click(screen.getByTestId('advanced-log-delete'));

    await vi.waitFor(() => expect(deleteLogs).toHaveBeenCalledOnce());
    unmount();
  });
});
