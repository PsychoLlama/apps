import type { Board } from '../board';
import type { Step } from '../step';

/** Looks for one place a technique gets somewhere. */
export type Finder = (board: Board) => Step | undefined;
