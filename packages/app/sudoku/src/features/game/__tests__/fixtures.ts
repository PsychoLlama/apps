import type { Puzzle } from '../../engine';
import { squaresOf, type OpenedGame } from '../game';

/** A saved game that nobody has played yet. */
export const freshGame = (puzzle: Puzzle): OpenedGame => ({
  id: 1,
  puzzle,
  squares: squaresOf(puzzle),
  moves: [],
  hints: [],
});
