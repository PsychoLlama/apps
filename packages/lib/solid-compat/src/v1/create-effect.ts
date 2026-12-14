import { assert } from '@lib/assert';
import {
  createEffect as createTrackedEffect,
  getOwner,
  onCleanup,
  untrack,
} from 'solid-js';

/** Options for {@link createEffect}. */
export interface EffectOptions {
  /** Skip the first run, and wait for a dependency to change. */
  defer?: boolean;
}

/**
 * Run a side effect whenever what `compute` reads changes.
 *
 * `compute` is the only tracked half: it reads reactive state and
 * returns what the effect needs. `effect` receives that value untracked,
 * along with the one it last received, and may return a cleanup that
 * runs before its next call and when the owner is disposed.
 *
 * Stands in for Solid 2's two-argument `createEffect`, which replaces
 * the single-function form and `on()`. Delete once `@lib/ui` is on
 * Solid 2.
 */
export const createEffect = <T>(
  compute: (prev: T | undefined) => T,
  effect: (value: T, prev?: T) => (() => void) | void,
  options?: EffectOptions,
): void => {
  let deferred = options?.defer === true;
  let applied: T | undefined;

  createTrackedEffect<T | undefined>((prev) => {
    const value = compute(prev);

    if (deferred) {
      deferred = false;
      return value;
    }

    const last = applied;
    applied = value;

    // Solid 2 drops an `onCleanup` registered here without a word. Catch
    // it now, while the cleanup still has somewhere to go.
    const owner = getOwner();
    const registered = owner?.cleanups?.length ?? 0;
    const cleanup = untrack(() => effect(value, last));

    assert(
      (owner?.cleanups?.length ?? 0) === registered,
      '`onCleanup` inside an effect is dropped by Solid 2. Return the cleanup instead.',
    );

    if (cleanup) onCleanup(cleanup);

    return value;
  }, undefined);
};
