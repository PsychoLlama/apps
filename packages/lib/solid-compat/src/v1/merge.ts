import { mergeProps } from 'solid-js';

/**
 * Reactive view of several prop sources as one, later sources winning.
 * A source may be a function, read each time a key is.
 *
 * Stands in for Solid 2's `merge`, which replaces `mergeProps`. The two
 * differ on an explicit `undefined`: `mergeProps` skips it, and `merge`
 * lets it override. Use `defaults` where that matters. Delete once
 * `@lib/ui` is on Solid 2.
 */
export const merge: typeof mergeProps = mergeProps;
