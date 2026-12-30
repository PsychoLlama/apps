/**
 * Generates and solves Sudoku puzzles. Plain functions over plain data,
 * so it runs anywhere, a worker included.
 */

export { DIFFICULTIES, type Difficulty } from './difficulty';
export { generatePuzzle, type Puzzle } from './generate';
export type { Grid, House } from './grid';
export { findHint, type Hint } from './hint';
export { createSeed, parsePuzzleId, type PuzzleRecipe } from './puzzle-id';
export type { Candidate, Elimination, Placement, Technique } from './step';
