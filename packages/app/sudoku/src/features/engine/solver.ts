import { applyStep, createBoard, type Board } from './board';
import type { Grid } from './grid';
import type { Step, Technique } from './step';
import { findSwordfish, findXWing } from './techniques/fish';
import { findClaiming, findPointing } from './techniques/intersections';
import {
  findHiddenSingleInBox,
  findHiddenSingleInLine,
  findNakedSingle,
} from './techniques/singles';
import {
  findHiddenPair,
  findHiddenTriple,
  findNakedPair,
  findNakedTriple,
} from './techniques/subsets';
import type { Finder } from './techniques/technique';
import { findXyWing } from './techniques/xy-wing';

const FINDERS: Readonly<Record<Technique, Finder>> = {
  'hidden-single-box': findHiddenSingleInBox,
  'hidden-single-line': findHiddenSingleInLine,
  'naked-single': findNakedSingle,
  pointing: findPointing,
  claiming: findClaiming,
  'naked-pair': findNakedPair,
  'hidden-pair': findHiddenPair,
  'naked-triple': findNakedTriple,
  'hidden-triple': findHiddenTriple,
  'x-wing': findXWing,
  'xy-wing': findXyWing,
  swordfish: findSwordfish,
};

/** The next step, by the first of `techniques` that gets anywhere. */
export const findStep = (
  board: Board,
  techniques: readonly Technique[],
): Step | undefined => {
  for (const technique of techniques) {
    const step = FINDERS[technique](board);
    if (step) return step;
  }
};

/**
 * Solve a grid the way a person would, trying `techniques` in order at
 * every step. Gives the steps taken, or `undefined` if it gets stuck.
 *
 * It never guesses, so finishing proves there's only one solution.
 */
export const solve = (
  grid: Grid,
  techniques: readonly Technique[],
): readonly Step[] | undefined => {
  const board = createBoard(grid);
  const steps: Step[] = [];

  while (board.empty > 0) {
    const step = findStep(board, techniques);
    if (!step) return undefined;
    applyStep(board, step);
    steps.push(step);
  }

  return steps;
};
