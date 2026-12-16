import { createRoot, createSignal, flush } from 'solid-js';
import { __testingFlushCooling, useExclusive } from '../use-exclusive';

/**
 * A tooltip as far as exclusivity is concerned: shown or not. Hold it
 * with `using`: the page is shared, so one left behind still answers to
 * the next test's.
 */
const setup = (id: string) =>
  createRoot((dispose) => {
    const [showing, setShowing] = createSignal(false);
    const onSuperseded = vi.fn(() => void setShowing(false));
    useExclusive({ id, showing, onSuperseded });

    return { setShowing, onSuperseded, [Symbol.dispose]: dispose };
  });

describe('useExclusive', () => {
  afterEach(() => {
    __testingFlushCooling();
    flush();
  });

  it('supersedes the tooltip showing when another shows', () => {
    using first = setup('first');
    using second = setup('second');

    first.setShowing(true);
    flush();
    second.setShowing(true);
    flush();

    expect(first.onSuperseded).toHaveBeenCalledOnce();
    expect(second.onSuperseded).not.toHaveBeenCalled();
  });

  it('keeps a tooltip that shows as the last one unmounts', () => {
    // Both land in one flush, which finds the page empty before the new
    // tooltip has claimed it.
    using first = setup('first');
    using second = setup('second');

    first.setShowing(true);
    flush();
    second.setShowing(true);
    first[Symbol.dispose]();
    flush();

    expect(second.onSuperseded).not.toHaveBeenCalled();
  });
});
