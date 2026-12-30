import { createTestController } from '@lib/effects/testing';
import { $clock } from '../clock';

const setHidden = (hidden: boolean) => {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
  document.dispatchEvent(new Event('visibilitychange'));
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('$clock', () => {
  it('counts on from the time already played', async () => {
    await using effects = createTestController();
    const clock = effects.use($clock);

    vi.advanceTimersByTime(500);
    clock.restart(10_000);
    vi.advanceTimersByTime(3000);

    expect(clock.read()).toBe(13_000);
  });

  it('pauses while the page is hidden', async () => {
    await using effects = createTestController();
    const clock = effects.use($clock);

    vi.advanceTimersByTime(1000);
    setHidden(true);
    vi.advanceTimersByTime(60_000);
    expect(clock.read()).toBe(1000);

    setHidden(false);
    vi.advanceTimersByTime(1000);
    expect(clock.read()).toBe(2000);
  });
});
