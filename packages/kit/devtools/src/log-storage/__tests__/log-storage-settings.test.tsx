import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { constant, type ValueOf } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import { defineCell } from '@lib/state';
import { $deleted, $deleteLogs } from '../log-storage';
import { LogStorageSettings } from '../log-storage-settings';

const $alreadyDeleted = defineCell(() => true);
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
});

describe('LogStorageSettings', () => {
  it('has nothing to export without a service worker', async () => {
    await using effects = createTestController();
    const { unmount } = mount(effects);

    expect(screen.getByTestId('devtools-log-export')).toBeDisabled();
    unmount();
  });

  it('deletes the logs', async () => {
    const user = userEvent.setup();
    await using effects = createTestController();
    const { unmount } = mount(effects);

    await user.click(screen.getByTestId('devtools-log-delete'));

    await vi.waitFor(() => expect(deleteLogs).toHaveBeenCalledOnce());
    unmount();
  });

  it('says when the logs are gone', async () => {
    await using effects = createTestController();
    effects.replace($deleted, $alreadyDeleted);
    const { unmount } = mount(effects);

    expect(screen.getByRole('status')).toHaveTextContent('Logs deleted');
    unmount();
  });
});
