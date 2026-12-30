import type { Difficulty } from './difficulty';

/** What it takes to generate a puzzle. The same recipe gives the same one. */
export interface PuzzleRecipe {
  /** How hard to make it. */
  difficulty: Difficulty;

  /** Any text. Picks one puzzle out of all those as hard. */
  seed: string;
}

/**
 * Names what the generator makes of a seed. Raise it with any change that
 * gives a different puzzle for the same recipe, so that no two puzzles
 * share an ID.
 */
const VERSION = 'v1';

/** Write a recipe as a short ID, such as `v1:hard:k3f9x2`. */
export const formatPuzzleId = ({ difficulty, seed }: PuzzleRecipe): string =>
  `${VERSION}:${difficulty}:${seed}`;

/** Pick a seed at random, for a puzzle nobody asked for by name. */
export const createSeed = (): string =>
  crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
