import type { Technique } from './step';

/** How hard a puzzle is, by the hardest reasoning it takes to solve. */
export type Difficulty = 'beginner' | 'easy' | 'medium' | 'hard' | 'extreme';

interface Level {
  /** The name of the level. */
  difficulty: Difficulty;

  /**
   * The techniques it introduces, easiest first. A puzzle needs at least
   * one of them, and nothing from the levels after.
   */
  introduces: readonly Technique[];

  /** The fewest clues to leave. Easier puzzles are kinder with more. */
  minClues: number;
}

/**
 * Easiest first. The order of techniques roughly follows Sudoku
 * Explainer's ratings.
 */
const LEVELS: readonly Level[] = [
  {
    difficulty: 'beginner',
    introduces: ['hidden-single-box'],
    minClues: 36,
  },
  {
    difficulty: 'easy',
    introduces: ['hidden-single-line'],
    minClues: 30,
  },
  {
    difficulty: 'medium',
    introduces: ['naked-single', 'pointing', 'claiming'],
    minClues: 0,
  },
  {
    difficulty: 'hard',
    introduces: ['naked-pair', 'hidden-pair', 'naked-triple', 'hidden-triple'],
    minClues: 0,
  },
  {
    difficulty: 'extreme',
    introduces: ['x-wing', 'xy-wing', 'swordfish'],
    minClues: 0,
  },
];

/** Every difficulty, easiest first. */
export const DIFFICULTIES: readonly Difficulty[] = LEVELS.map(
  (level) => level.difficulty,
);

/** Every technique, easiest first. Enough to solve any puzzle we make. */
export const TECHNIQUES: readonly Technique[] = LEVELS.flatMap(
  (level) => level.introduces,
);

/** What a puzzle of some difficulty has to live up to. */
export interface Requirements {
  /** The techniques that can be used, easiest first. */
  allowed: readonly Technique[];

  /** The techniques that make it this hard. It has to need one. */
  required: readonly Technique[];

  /** The fewest clues it can have. */
  minClues: number;
}

/** Look up what a difficulty asks of a puzzle. */
export const requirementsOf = (difficulty: Difficulty): Requirements => {
  const rank = DIFFICULTIES.indexOf(difficulty);
  const { introduces, minClues } = LEVELS[rank];

  return {
    allowed: LEVELS.slice(0, rank + 1).flatMap((level) => level.introduces),
    required: introduces,
    minClues,
  };
};
