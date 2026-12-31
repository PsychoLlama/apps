import { defineCommand, defineStore } from '@lib/state';
import { PEERS, type Puzzle } from '../engine';

/** What one square of the board holds. */
export interface Square {
  /** The digit in it. `undefined` when it's empty. */
  digit: number | undefined;

  /** Whether the digit came with the puzzle, so it can't be changed. */
  given: boolean;

  /** Candidates penciled into it, smallest first. Eight at most. */
  notes: number[];

  /**
   * Whether a check marked it as wrong. Lasts until the square changes or
   * the board is checked again.
   */
  flagged?: boolean;
}

/** A square to read from. */
export type SquareView = Readonly<Omit<Square, 'notes'>> & {
  readonly notes: readonly number[];
};

/** What a square held before a move. */
export interface Before {
  /** The square's position. */
  index: number;

  /** The digit that was in it. */
  digit: number | undefined;

  /** The notes that were in it. */
  notes: number[];
}

/**
 * A kind of help.
 *
 * - `single` fills in a square.
 * - `validate` flags digits that don't match the solution.
 * - `mismatches` flags digits that break the rules.
 * - `auto-notes` pencils in every candidate.
 */
export type HintKind = 'single' | 'validate' | 'mismatches' | 'auto-notes';

/** One time the player took a hint. */
export interface HintUse {
  /** The help they got. */
  kind: HintKind;

  /** How long they'd been playing, in milliseconds. */
  elapsed: number;
}

/** The puzzle being played, and how far along it is. */
export interface GameState {
  /**
   * Which saved game this is. `undefined` until one is opened, or when
   * it couldn't be saved.
   */
  id: number | undefined;

  /** The puzzle. `undefined` until a game is opened. */
  puzzle: Puzzle | undefined;

  /** All 81 squares, row by row. Empty until a game is opened. */
  squares: Square[];

  /** Every move since the start, oldest first, by what it wrote over. */
  moves: Before[][];

  /** Every hint taken, oldest first. */
  hints: HintUse[];
}

/** A game to play, new or picked up again. */
export type OpenedGame = GameState & { puzzle: Puzzle };

/** A game to read from. */
type Game = {
  readonly puzzle: GameState['puzzle'];
  readonly squares: readonly Readonly<Pick<Square, 'digit'>>[];
};

/** Nine notes say as much as none, and the board has no room for them. */
export const MAX_NOTES = 8;

/** The game being played. Lasts as long as something holds it. */
export const $game = defineStore<GameState>(() => ({
  id: undefined,
  puzzle: undefined,
  squares: [],
  moves: [],
  hints: [],
}));

/** Whether every square has the right digit. */
export const isSolved = ({ puzzle, squares }: Game): boolean =>
  puzzle !== undefined &&
  squares.every(({ digit }, index) => digit === puzzle.solution[index]);

/**
 * Change squares as one move, for undo to take back together. A solved
 * game stays as it is.
 */
export const move = (
  state: GameState,
  indexes: readonly number[],
  change: (square: Square, index: number) => void,
): void => {
  if (isSolved(state)) return;

  state.moves.push(
    indexes.map((index) => {
      const { digit, notes } = state.squares[index];
      return { index, digit, notes: [...notes] };
    }),
  );

  for (const index of indexes) {
    const square = state.squares[index];
    square.flagged = false;
    change(square, index);
  }
};

/**
 * Put a digit in a square, over any notes there. Rubs it out of the notes
 * in the same row, column, and box, as part of the same move.
 */
export const placeDigit = (
  state: GameState,
  index: number,
  digit: number,
): void => {
  const noted = PEERS[index].filter((peer) =>
    state.squares[peer].notes.includes(digit),
  );

  move(state, [index, ...noted], (square, changed) => {
    if (changed === index) {
      square.digit = digit;
      square.notes = [];
    } else {
      square.notes = square.notes.filter((note) => note !== digit);
    }
  });
};

const clear = (square: Square) => {
  square.digit = undefined;
  square.notes = [];
};

/** Whether the player has put anything in a square. */
export const isMarked = (square: SquareView): boolean =>
  !square.given && (square.digit !== undefined || square.notes.length > 0);

/** A puzzle's squares before anyone has played it. */
export const squaresOf = ({ givens }: Puzzle): Square[] =>
  givens.map((digit) => ({
    digit: digit === 0 ? undefined : digit,
    given: digit !== 0,
    notes: [],
  }));

/** A game was opened. Replaces the one before it. */
export const $gameOpened = defineCommand(
  [$game],
  ([, write]) =>
    ({ id, puzzle, squares, moves, hints }: OpenedGame) => {
      write((state) => {
        Object.assign(state, { id, puzzle, squares, moves, hints });
      });
    },
);

/**
 * The player put a digit in a square, right or wrong. Takes the place of
 * any notes there, and comes out of the notes it rules out.
 */
export const $digitEntered = defineCommand(
  [$game],
  ([, write]) =>
    (index: number, digit: number) => {
      write((state) => {
        const square = state.squares[index];
        if (square.given || square.digit === digit) return;

        placeDigit(state, index, digit);
      });
    },
);

/** The player penciled a digit into an empty square, or rubbed it out. */
export const $noteToggled = defineCommand(
  [$game],
  ([, write]) =>
    (index: number, digit: number) => {
      write((state) => {
        const { digit: filled, notes } = state.squares[index];
        const noted = notes.includes(digit);
        if (filled !== undefined) return;
        if (!noted && notes.length >= MAX_NOTES) return;

        move(state, [index], (square) => {
          square.notes = noted
            ? notes.filter((note) => note !== digit)
            : [...notes, digit].sort((left, right) => left - right);
        });
      });
    },
);

/** The player erased a square, notes and all. */
export const $squareErased = defineCommand(
  [$game],
  ([, write]) =>
    (index: number) => {
      write((state) => {
        if (isMarked(state.squares[index])) move(state, [index], clear);
      });
    },
);

/** The player went back to the puzzle as it came. Undo brings it back. */
export const $gameReset = defineCommand([$game], ([, write]) => () => {
  write((state) => {
    const marked = [...state.squares.keys()].filter((index) =>
      isMarked(state.squares[index]),
    );
    if (marked.length > 0) move(state, marked, clear);
  });
});

/** The player took back their last move. */
export const $moveUndone = defineCommand([$game], ([, write]) => () => {
  write((state) => {
    if (isSolved(state)) return;

    for (const { index, digit, notes } of state.moves.pop() ?? []) {
      state.squares[index].digit = digit;
      state.squares[index].notes = [...notes];
      state.squares[index].flagged = false;
    }
  });
});
