/** Repeatable randomness: the same seed always makes the same choices. */
export interface Random {
  /** A whole number from 0 up to, but not including, `limit`. */
  below: (limit: number) => number;

  /** A copy of the list in random order. */
  shuffle: <Item>(items: readonly Item[]) => Item[];
}

const UINT32_RANGE = 2 ** 32;

/** Spreads a string over as many 32-bit numbers as are asked for (xmur3). */
const createHash = (text: string) => {
  let hash = 1779033703 ^ text.length;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 3432918353);
    hash = (hash << 13) | (hash >>> 19);
  }

  return () => {
    hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
    hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
    hash ^= hash >>> 16;
    return hash >>> 0;
  };
};

/**
 * Seed a random number generator (sfc32). It only does integer math, so
 * every browser agrees on what a seed gives.
 *
 * Puzzle IDs depend on this. Changing what a seed produces takes a new
 * version in `puzzle-id.ts`.
 */
export const createRandom = (seed: string): Random => {
  const hash = createHash(seed);
  let first = hash();
  let second = hash();
  let third = hash();
  let counter = hash();

  const next = () => {
    const output = (first + second + counter) | 0;
    counter = (counter + 1) | 0;
    first = second ^ (second >>> 9);
    second = (third + (third << 3)) | 0;
    third = (((third << 21) | (third >>> 11)) + output) | 0;
    return output >>> 0;
  };

  // The first few outputs still resemble the seed.
  for (let round = 0; round < 12; round += 1) next();

  const below = (limit: number) => {
    // Taking a remainder favors small numbers unless the range divides
    // evenly, so redraw anything past the last even multiple.
    const ceiling = UINT32_RANGE - (UINT32_RANGE % limit);
    let value = next();
    while (value >= ceiling) value = next();
    return value % limit;
  };

  const shuffle = <Item>(items: readonly Item[]) => {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const other = below(index + 1);
      [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
    }
    return shuffled;
  };

  return { below, shuffle };
};
