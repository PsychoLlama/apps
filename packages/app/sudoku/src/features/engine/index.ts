/**
 * Generates and solves Sudoku puzzles. Plain functions over plain data,
 * so it runs anywhere, a worker included.
 */

export { findMismatches, findMistakes, listCandidates } from './check';
export { DIFFICULTIES, type Difficulty } from './difficulty';
export { generatePuzzle, type Puzzle } from './generate';
export { PEERS } from './grid';
export { findHint } from './hint';
export { createSeed, type PuzzleRecipe } from './puzzle-id';
