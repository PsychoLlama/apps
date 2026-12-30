import { applyStep, createBoard } from './board';
import { TECHNIQUES } from './difficulty';
import { SQUARES, type Grid } from './grid';
import { findStep } from './solver';
import type { Elimination, Placement } from './step';

/** Help with a puzzle: what's wrong with it, or else what comes next. */
export type Hint =
  | {
      kind: 'mistakes';

      /** Positions of the squares with the wrong digit. Never empty. */
      squares: readonly number[];
    }
  | {
      kind: 'next';

      /** A square that can be filled in now. */
      placement: Placement;

      /**
       * What to rule out first, in order. Empty when the square can be
       * filled right away. Some may turn out not to matter to it.
       */
      eliminations: readonly Elimination[];
    };

/**
 * Work out the easiest way forward from the digits on the board.
 * Mistakes come first, since nothing sound follows from them.
 *
 * Gives `undefined` for a finished puzzle, or one that would take
 * guessing. Puzzles from `generatePuzzle` never do.
 */
export const findHint = (grid: Grid, solution: Grid): Hint | undefined => {
  const mistakes = SQUARES.filter(
    (square) => grid[square] !== 0 && grid[square] !== solution[square],
  );
  if (mistakes.length > 0) return { kind: 'mistakes', squares: mistakes };

  const board = createBoard(grid);
  const eliminations: Elimination[] = [];

  while (board.empty > 0) {
    const step = findStep(board, TECHNIQUES);
    if (!step) return undefined;
    if (step.kind === 'placement') {
      return { kind: 'next', placement: step, eliminations };
    }

    applyStep(board, step);
    eliminations.push(step);
  }
};
