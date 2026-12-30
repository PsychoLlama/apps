/**
 * Generates and solves Sudoku puzzles. Plain functions over plain data,
 * so it runs anywhere, a worker included.
 */

export { DIFFICULTIES, type Difficulty } from './difficulty';
export { generatePuzzle, type Puzzle } from './generate';
export { findHint, type Hint } from './hint';
export { createSeed, type PuzzleRecipe } from './puzzle-id';
