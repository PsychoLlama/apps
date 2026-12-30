import type { House } from './grid';

/** A way of reasoning about the board that people use, by its usual name. */
export type Technique =
  | 'hidden-single-box'
  | 'hidden-single-line'
  | 'naked-single'
  | 'pointing'
  | 'claiming'
  | 'naked-pair'
  | 'hidden-pair'
  | 'naked-triple'
  | 'hidden-triple'
  | 'x-wing'
  | 'xy-wing'
  | 'swordfish';

/** A digit in a square, whether it goes there or can't. */
export interface Candidate {
  /** The square's position. */
  square: number;

  /** The digit. */
  digit: number;
}

/** A step that proves which digit goes in a square. */
export interface Placement extends Candidate {
  kind: 'placement';

  /** The reasoning behind it. */
  technique: Technique;

  /**
   * The house with nowhere else for the digit. Left out when the square
   * itself is the reason, having no other digit left.
   */
  house?: House;
}

/** A step that only rules digits out, making way for later ones. */
export interface Elimination {
  kind: 'elimination';

  /** The reasoning behind it. */
  technique: Technique;

  /** Positions of the squares that prove it. */
  squares: readonly number[];

  /** The digits the proof is about. */
  digits: readonly number[];

  /** The houses the proof looks at. Empty for an XY-wing. */
  houses: readonly House[];

  /** What it rules out. Never empty. */
  eliminated: readonly Candidate[];
}

/** One move in solving a puzzle. It always follows from the board. */
export type Step = Placement | Elimination;
