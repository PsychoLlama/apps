import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { $clock, $secondsPlayed } from '../clock';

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

  it('shows whole seconds, and none that pass while hidden', async () => {
    await using effects = createTestController();
    const seconds = effects.use($secondsPlayed);
    const clock = effects.use($clock);
    const pass = (time: number) => {
      vi.advanceTimersByTime(time);
      flush();
      return seconds();
    };

    clock.restart(61_400);
    expect(pass(0)).toBe(61);
    expect(pass(599)).toBe(61);
    expect(pass(1)).toBe(62);

    setHidden(true);
    expect(pass(60_000)).toBe(62);
    setHidden(false);
    expect(pass(999)).toBe(62);
    expect(pass(1)).toBe(63);
  });

  it('stays stopped until the next restart', async () => {
    await using effects = createTestController();
    const clock = effects.use($clock);
    clock.restart(5000);

    clock.stop();
    setHidden(true);
    setHidden(false);
    vi.advanceTimersByTime(5000);
    expect(clock.read()).toBe(5000);

    clock.restart(0);
    vi.advanceTimersByTime(1000);
    expect(clock.read()).toBe(1000);
  });
});
