import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { reactive, withTeardown } from '@lib/effects-next';
import { createTestController } from '@lib/effects-next/testing';
import { environment, reset, updateConfig } from '@lib/runtime-config';
import type * as RuntimeConfig from '@lib/runtime-config';
import { observeOption } from '@lib/runtime-config/effects';
import { assert } from '@lib/assert';
import { filter } from '@lib/observability/config';
import { StandaloneRouter } from '@lib/solid-compat/router';
import { defaultLogFilter } from '../../effects/log-filter';
import { LogFilterSettings } from '../log-filter-settings';

vi.mock('@lib/runtime-config', async (importOriginal) => ({
  ...(await importOriginal<typeof RuntimeConfig>()),
  reset: vi.fn(),
  updateConfig: vi.fn(),
}));

// Reading the option is `observeOption`'s to test. Here it hands the
// control a pattern.
vi.mock('@lib/runtime-config/effects', () => ({
  observeOption: vi.fn(),
}));

// Mount the group with the given pattern in effect.
const mount = (
  effects: ReturnType<typeof createTestController>,
  pattern: string,
) => {
  vi.mocked(observeOption).mockResolvedValue(
    withTeardown(
      reactive(() => ({ pattern })),
      () => {},
    ),
  );
  const Effects = effects.createRenderContext();

  return render(() => (
    <Effects>
      {/* The group links to the syntax guide. */}
      <StandaloneRouter>
        <LogFilterSettings />
      </StandaloneRouter>
    </Effects>
  ));
};

// The test id is on the field's frame, around the input.
const field = () => {
  const input = screen
    .getByTestId('advanced-log-filter')
    .querySelector('input');
  assert(input, 'The log filter has no input.');

  return input;
};

beforeEach(() => {
  vi.mocked(observeOption).mockReset();
  vi.mocked(reset).mockReset();
  vi.mocked(updateConfig).mockReset();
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
      expect(updateConfig).toHaveBeenCalledWith(filter, {
        [environment]: { pattern: 'net:*' },
      }),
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

    expect(updateConfig).not.toHaveBeenCalled();
    unmount();
  });

  it('resets an override', async () => {
    const user = userEvent.setup();
    await using effects = createTestController();
    const { unmount } = mount(effects, 'app:*');
    const button = await screen.findByTestId('advanced-log-filter-reset');
    expect(button).toBeEnabled();

    await user.click(button);

    await vi.waitFor(() =>
      expect(reset).toHaveBeenCalledWith(filter, [environment]),
    );
    unmount();
  });

  it('has nothing to reset on the default pattern', async () => {
    await using effects = createTestController();
    const { unmount } = mount(effects, defaultLogFilter);

    expect(
      await screen.findByTestId('advanced-log-filter-reset'),
    ).toBeDisabled();
    unmount();
  });
});
