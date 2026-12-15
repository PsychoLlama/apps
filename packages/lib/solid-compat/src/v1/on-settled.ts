import { onCleanup, onMount } from 'solid-js';

/**
 * Run `callback` once, after the component has rendered and only in the
 * browser. It may return a cleanup, which runs when the owner is
 * disposed.
 *
 * Stands in for Solid 2's `onSettled`, which replaces `onMount`.
 */
export const onSettled = (callback: () => (() => void) | void): void => {
  onMount(() => {
    const cleanup = callback();

    if (cleanup) onCleanup(cleanup);
  });
};
