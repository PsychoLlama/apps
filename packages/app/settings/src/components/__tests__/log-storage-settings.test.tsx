import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { createTestController } from '@lib/effects-next/testing';
import { deleteDatabase } from '@lib/holz-idb-backend/database';
import { LOGS_DATABASE } from '@lib/observability/storage';
import { LogStorageSettings } from '../log-storage-settings';

vi.mock('@lib/holz-idb-backend/database', () => ({
  deleteDatabase: vi.fn(),
}));

// Mount the group the way a page does, on a graph the test owns.
const mount = (effects: ReturnType<typeof createTestController>) => {
  const Effects = effects.createRenderContext();

  return render(() => (
    <Effects>
      <LogStorageSettings />
    </Effects>
  ));
};

beforeEach(() => {
  vi.mocked(deleteDatabase).mockReset();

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
    vi.mocked(deleteDatabase).mockResolvedValue();
    await using effects = createTestController();
    const { unmount } = mount(effects);

    await user.click(screen.getByTestId('advanced-log-delete'));

    await vi.waitFor(() =>
      expect(deleteDatabase).toHaveBeenCalledExactlyOnceWith(
        LOGS_DATABASE.name,
      ),
    );
    unmount();
  });
});
