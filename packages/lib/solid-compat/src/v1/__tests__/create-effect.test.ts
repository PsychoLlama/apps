import { createRoot, createSignal, getListener, onCleanup } from 'solid-js';
import { createEffect } from '../create-effect';

/**
 * Each case mirrors a probe run against `solid-js@2.0.5`, so the log it
 * expects is the one Solid 2 produced — bar Solid 2 needing a `flush()`
 * between a write and its effects.
 */
describe('createEffect', () => {
  it('hands the effect each value with the one before it', () => {
    const log: string[] = [];
    const [count, setCount] = createSignal(1);

    const dispose = createRoot((dispose) => {
      createEffect(
        (prev) => {
          log.push(`compute(${String(prev)})`);
          return count();
        },
        (value, prev) => {
          log.push(`effect(${String(value)}, ${String(prev)})`);
        },
      );

      return dispose;
    });

    setCount(2);
    dispose();

    expect(log).toEqual([
      'compute(undefined)',
      'effect(1, undefined)',
      'compute(1)',
      'effect(2, 1)',
    ]);
  });

  it('runs the returned cleanup before the next effect and on disposal', () => {
    const log: string[] = [];
    const [count, setCount] = createSignal(1);

    const dispose = createRoot((dispose) => {
      createEffect(count, (value) => {
        log.push(`effect(${String(value)})`);
        return () => log.push(`cleanup(${String(value)})`);
      });

      return dispose;
    });

    setCount(2);
    expect(log).toEqual(['effect(1)', 'cleanup(1)', 'effect(2)']);

    dispose();
    expect(log).toEqual(['effect(1)', 'cleanup(1)', 'effect(2)', 'cleanup(2)']);
  });

  it('runs the effect again when compute returns an equal value', () => {
    const effect = vi.fn();
    const [count, setCount] = createSignal(1);

    createRoot(() => {
      createEffect(
        () => count() > 0,
        (positive) => {
          effect(positive);
        },
      );
    });

    setCount(2);
    setCount(3);

    expect(effect.mock.calls).toEqual([[true], [true], [true]]);
  });

  it('tracks compute only', () => {
    const effect = vi.fn();
    const [tracked] = createSignal(1);
    const [untracked, setUntracked] = createSignal(1);

    createRoot(() => {
      createEffect(tracked, () => {
        effect(untracked(), getListener());
      });
    });

    setUntracked(2);

    expect(effect.mock.calls).toEqual([[1, null]]);
  });

  it('skips the first effect when deferred', () => {
    const log: string[] = [];
    const [count, setCount] = createSignal(1);

    createRoot(() => {
      createEffect(
        (prev) => {
          log.push(`compute(${String(prev)})`);
          return count();
        },
        (value, prev) => {
          log.push(`effect(${String(value)}, ${String(prev)})`);
        },
        { defer: true },
      );
    });

    expect(log).toEqual(['compute(undefined)']);

    setCount(2);
    setCount(3);

    // The skipped value never reached the effect, so it isn't `prev`.
    expect(log).toEqual([
      'compute(undefined)',
      'compute(1)',
      'effect(2, undefined)',
      'compute(2)',
      'effect(3, 2)',
    ]);
  });

  it('keeps cleanups registered by compute', () => {
    const log: string[] = [];
    const [count, setCount] = createSignal(1);

    const dispose = createRoot((dispose) => {
      createEffect(
        () => {
          onCleanup(() => log.push('compute cleanup'));
          return count();
        },
        (value) => {
          log.push(`effect(${String(value)})`);
        },
      );

      return dispose;
    });

    setCount(2);
    dispose();

    expect(log).toEqual([
      'effect(1)',
      'compute cleanup',
      'effect(2)',
      'compute cleanup',
    ]);
  });

  it('rejects onCleanup inside the effect', () => {
    const [count] = createSignal(1);

    expect(() =>
      createRoot(() => {
        createEffect(count, () => {
          onCleanup(() => {});
        });
      }),
    ).toThrow(/Return the cleanup instead/);
  });

  it('lets the effect write, and wakes what reads it', () => {
    const seen: number[] = [];
    const [count, setCount] = createSignal(1);
    const [scaled, setScaled] = createSignal(0);

    createRoot(() => {
      createEffect(count, (value) => {
        setScaled(value * 10);
      });

      createEffect(scaled, (value) => {
        seen.push(value);
      });
    });

    setCount(2);

    expect(seen.at(-1)).toBe(20);
  });
});
