import { requirementsOf, type Requirements } from './difficulty';
import { SQUARE_COUNT, SQUARES, type Grid } from './grid';
import { formatPuzzleId, type PuzzleRecipe } from './puzzle-id';
import { createRandom, type Random } from './random';
import { findSolutions } from './search';
import { solve } from './solver';

/** A puzzle to play. */
export interface Puzzle extends PuzzleRecipe {
  /** Its recipe in short. Generates the same puzzle again. */
  id: string;

  /** The digits it starts with. */
  givens: Grid;

  /** The one way to fill it in. */
  solution: Grid;
}

const EMPTY_GRID: Grid = SQUARES.map(() => 0);

/** The first half of the squares. Each has a partner in the other half. */
const HALF = SQUARES.slice(0, Math.ceil(SQUARE_COUNT / 2));

/**
 * Take away clues for as long as the allowed techniques can solve what's
 * left. Goes in pairs, so the pattern looks the same upside down.
 */
const removeClues = (
  solution: Grid,
  { allowed, minClues }: Requirements,
  random: Random,
): Grid => {
  let givens = solution;
  let clues = SQUARE_COUNT;

  for (const square of random.shuffle(HALF)) {
    const partner = SQUARE_COUNT - 1 - square;
    const removed = square === partner ? 1 : 2;
    if (clues - removed < minClues) continue;

    const fewer = givens.with(square, 0).with(partner, 0);
    if (!solve(fewer, allowed)) continue;
    givens = fewer;
    clues -= removed;
  }

  return givens;
};

/**
 * Generate a puzzle. The same recipe always gives the same one. It has
 * one solution, found without guessing.
 *
 * Harder puzzles take many tries. They can hold up the thread for the
 * better part of a second, or longer on a phone.
 */
export const generatePuzzle = (recipe: PuzzleRecipe): Puzzle => {
  const id = formatPuzzleId(recipe);
  const random = createRandom(id);
  const requirements = requirementsOf(recipe.difficulty);

  for (;;) {
    const [solution] = findSolutions(EMPTY_GRID, {
      limit: 1,
      order: random.shuffle,
    });
    const givens = removeClues(solution, requirements, random);

    // Easier techniques always go first, so using one from this level
    // means the puzzle can't be solved without it.
    const steps = solve(givens, requirements.allowed);
    const hardEnough = steps?.some((step) =>
      requirements.required.includes(step.technique),
    );
    if (hardEnough) return { ...recipe, id, givens, solution };
  }
};
