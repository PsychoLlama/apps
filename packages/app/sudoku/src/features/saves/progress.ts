import type { Puzzle } from '../engine';
import {
  squaresOf,
  type Before,
  type HintUse,
  type Square,
} from '../game/game';

/** What changes about a game as it's played. */
export interface Progress {
  /** All 81 squares, row by row. */
  squares: Square[];

  /** Every move since the start, oldest first. */
  moves: Before[][];

  /**
   * Every hint taken, oldest first. Kept one by one, since some kinds
   * help more than others.
   */
  hints: HintUse[];

  /** How long it's been played, in milliseconds. */
  elapsed: number;
}

/** How far along a game is before anyone has played it. */
export const freshProgress = (puzzle: Puzzle): Progress => ({
  squares: squaresOf(puzzle),
  moves: [],
  hints: [],
  elapsed: 0,
});
