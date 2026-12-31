import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { constant, reactive, task, type ValueOf } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import { assert } from '@lib/assert';
import {
  defaultLogFilter,
  $logFilter,
  $resetFilter,
  $updateFilter,
} from '../log-filter';
import { LogFilterSettings } from '../log-filter-settings';

const updateFilter = vi.fn<ValueOf<typeof $updateFilter>>();
const resetFilter = vi.fn<ValueOf<typeof $resetFilter>>();

// Mount the group with the given pattern in effect.
const mount = (
  effects: ReturnType<typeof createTestController>,
  pattern: string,
) => {
  effects.replace(
    $logFilter,
    task(async () => reactive(() => ({ pattern }))),
  );
  effects.replace($updateFilter, constant(updateFilter));
  effects.replace($resetFilter, constant(resetFilter));
  const Effects = effects.createRenderContext();

  return render(() => (
    <Effects>
      <LogFilterSettings />
    </Effects>
  ));
};

// The test id is on the field's frame, around the input.
const field = () => {
  const input = screen
    .getByTestId('devtools-log-filter')
    .querySelector('input');
  assert(input, 'The log filter has no input.');

  return input;
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe('LogFilterSettings', () => {
  it('shows the pattern in effect', async () => {
    await using effects = createTestController();
    const { unmount } = mount(effects, 'app:*');

    await vi.waitFor(() => expect(field()).toHaveValue('app:*'));
    unmount();
  });

  it('saves a new pattern once the field is left', async () => {
    const user = userEvent.setup();
    await using effects = createTestController();
    const { unmount } = mount(effects, 'app:*');
    await vi.waitFor(() => expect(field()).toHaveValue('app:*'));

    await user.clear(field());
    await user.type(field(), 'net:*');
    await user.tab();

    await vi.waitFor(() =>
      expect(updateFilter).toHaveBeenCalledExactlyOnceWith('net:*'),
    );
    unmount();
  });

  it('leaves an unchanged pattern alone', async () => {
    const user = userEvent.setup();
    await using effects = createTestController();
    const { unmount } = mount(effects, 'app:*');
    await vi.waitFor(() => expect(field()).toHaveValue('app:*'));

    await user.click(field());
    await user.tab();

    expect(updateFilter).not.toHaveBeenCalled();
    unmount();
  });

  it('resets an override', async () => {
    const user = userEvent.setup();
    await using effects = createTestController();
    const { unmount } = mount(effects, 'app:*');
    const button = await screen.findByTestId('devtools-log-filter-reset');
    expect(button).toBeEnabled();

    await user.click(button);

    await vi.waitFor(() => expect(resetFilter).toHaveBeenCalledOnce());
    unmount();
  });

  it('has nothing to reset on the default pattern', async () => {
    await using effects = createTestController();
    const { unmount } = mount(effects, defaultLogFilter);

    expect(
      await screen.findByTestId('devtools-log-filter-reset'),
    ).toBeDisabled();
    unmount();
  });
});
