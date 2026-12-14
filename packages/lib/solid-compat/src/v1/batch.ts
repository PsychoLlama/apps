/**
 * Run `fn`, holding the effects of every write in it until it returns,
 * so they run once.
 *
 * Solid 2 already holds every write until its next flush and has no
 * `batch`. Solid 1 applies a write at once unless told otherwise, which
 * is all this is for: it goes away with Solid 1.
 */
export { batch } from 'solid-js';
