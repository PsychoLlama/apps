import { onCleanup } from 'solid-js';

/** How long a search waits for its next key, in ms. */
const TIMEOUT = 1000;

/** A search being typed at a list. */
export interface Typeahead {
  /** Add a key, returning the search so far. */
  push: (key: string) => string;

  /** Whether a search is underway, and a space belongs to it. */
  active: () => boolean;

  /** Forget the search. */
  reset: () => void;
}

/**
 * Collects keys typed at a list into a search, which lapses a second
 * after the last one. Pair it with `nextTypeaheadMatch` to find what the
 * search lands on. Not reactive: it's only read from key handlers.
 */
export const createTypeahead = (): Typeahead => {
  let search = '';
  let timer: ReturnType<typeof setTimeout> | undefined;

  const reset = () => {
    search = '';
    clearTimeout(timer);
  };

  onCleanup(reset);

  return {
    push: (key) => {
      clearTimeout(timer);
      timer = setTimeout(reset, TIMEOUT);
      search += key;

      return search;
    },
    active: () => search !== '',
    reset,
  };
};
