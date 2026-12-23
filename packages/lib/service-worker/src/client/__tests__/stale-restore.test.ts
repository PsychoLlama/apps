import type { MockInstance } from 'vitest';
import { stubContainer } from './fake-container';
import { watchForStaleRestore } from '../stale-restore';

const { warn } = vi.hoisted(() => ({ warn: vi.fn() }));

vi.mock(import('@lib/observability'), async (importOriginal) => {
  const original = await importOriginal();

  return {
    ...original,
    createLogger: (...args) =>
      Object.assign(original.createLogger(...args), { warn }),
  };
});

describe('watchForStaleRestore', () => {
  let listen: MockInstance<typeof window.addEventListener>;

  const restore = (persisted = true) =>
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted }));

  beforeEach(() => {
    warn.mockClear();
    listen = vi.spyOn(window, 'addEventListener');
  });

  // The watcher lasts as long as its page, so end it with the test.
  afterEach(() => {
    for (const [type, listener] of listen.mock.calls) {
      window.removeEventListener(type, listener);
    }

    vi.restoreAllMocks();
  });

  it('warns when the worker changed', () => {
    const container = stubContainer();
    watchForStaleRestore();
    container.takeOver();
    restore();
    expect(warn).toHaveBeenCalledOnce();
  });

  it('is quiet when the worker is the same', () => {
    stubContainer();
    watchForStaleRestore();
    restore();
    expect(warn).not.toHaveBeenCalled();
  });

  it("is quiet about a first visit's worker", () => {
    const container = stubContainer(null);
    watchForStaleRestore();
    container.takeOver();
    restore();
    expect(warn).not.toHaveBeenCalled();
  });

  it('is quiet about ordinary page loads', () => {
    const container = stubContainer();
    watchForStaleRestore();
    container.takeOver();
    restore(false);
    expect(warn).not.toHaveBeenCalled();
  });
});
