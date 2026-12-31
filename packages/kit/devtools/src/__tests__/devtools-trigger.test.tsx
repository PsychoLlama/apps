import { flush } from 'solid-js';
import { fireEvent, render, screen } from '@solidjs/testing-library';
import { createTestController } from '@lib/effects/testing';
import { Text } from '@lib/ui';
import { $devtoolsClosed, $devtoolsOpen } from '../devtools';
import { DevtoolsTrigger } from '../devtools-trigger';

// Mount a trigger around some text, on a graph the test owns.
const mount = (effects: ReturnType<typeof createTestController>) => {
  const Effects = effects.createRenderContext();

  return render(() => (
    <Effects>
      <DevtoolsTrigger>
        <Text as="span" selectable={false}>
          Settings
        </Text>
      </DevtoolsTrigger>
    </Effects>
  ));
};

/** Tap the content, pausing before each tap. */
const tap = (times: number, pause = 100) => {
  for (let count = 0; count < times; count++) {
    vi.advanceTimersByTime(pause);
    fireEvent.click(screen.getByText('Settings'));
  }

  flush();
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['performance'] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('DevtoolsTrigger', () => {
  it('opens on the fifth tap in a row', async () => {
    await using effects = createTestController();
    const open = effects.use($devtoolsOpen);
    const { unmount } = mount(effects);

    tap(4);
    expect(open()).toBe(false);

    tap(1);
    expect(open()).toBe(true);
    unmount();
  });

  it('starts over after a pause', async () => {
    await using effects = createTestController();
    const open = effects.use($devtoolsOpen);
    const { unmount } = mount(effects);

    tap(4);
    tap(1, 1000);
    expect(open()).toBe(false);

    tap(4);
    expect(open()).toBe(true);
    unmount();
  });

  it('takes a full row to open again', async () => {
    await using effects = createTestController();
    const open = effects.use($devtoolsOpen);
    const close = effects.use($devtoolsClosed);
    const { unmount } = mount(effects);
    tap(5);
    close();

    tap(4);
    expect(open()).toBe(false);

    tap(1);
    expect(open()).toBe(true);
    unmount();
  });
});
