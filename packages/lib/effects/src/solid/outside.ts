import { runWithOwner, untrack } from 'solid-js';

/**
 * Do the graph's work outside Solid's reactivity: under no owner, and
 * tracking nothing.
 *
 * The graph is not reactive. Left inside whatever asked, a task that
 * read a signal would make the asker depend on it, and a reactive value
 * read on the way to a dependent would too. Anything a task created
 * would also belong to the asker and go with it, whoever else held the
 * node.
 *
 * `runWithOwner` does both. `untrack` adds nothing to that, but it is
 * what tells Solid's dev build the reads are deliberate: without it, a
 * plan first held from an effect or a component body is warned about
 * every reactive value its tasks read.
 */
export const outsideReactivity = <Result>(work: () => Result): Result =>
  runWithOwner(null, () => untrack(work));
