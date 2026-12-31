import { gather, seq, task, type ValueOf } from '@lib/effects';
import { defineCell, defineCommand } from '@lib/state';
import {
  findHint,
  findMismatches,
  findMistakes,
  listCandidates,
} from '../engine';
import { $clock, type Clock } from './clock';
import {
  $game,
  isSolved,
  MAX_NOTES,
  move,
  placeDigit,
  writeNotes,
  type GameState,
  type HintKind,
} from './game';
import { $selection } from './selection';

/** What a check of the board found. */
export interface CheckResult {
  /** What was checked. */
  kind: 'validate' | 'mismatches';

  /** How many of the player's squares were flagged. */
  count: number;

  /** The game's count of changes. It's out of date after another. */
  changes: number;
}

/** What the last hint did, for the rest of the page to show. */
interface Outcome {
  /** The square it filled in, if it did. */
  filled?: number;

  /** What it found, if it was a check. */
  result?: CheckResult;
}

/** The last check of the board. `undefined` until there is one. */
export const $checkResult = defineCell<CheckResult | undefined>(
  () => undefined,
);

/** Flag the player's squares among `found`, and no others. */
const flag = (
  state: GameState,
  kind: CheckResult['kind'],
  found: readonly number[],
): Outcome => {
  const flagged = new Set(found.filter((index) => !state.squares[index].given));

  for (const [index, square] of state.squares.entries()) {
    const wanted = flagged.has(index);
    if (wanted !== (square.flagged ?? false)) square.flagged = wanted;
  }

  return { result: { kind, count: flagged.size, changes: state.changes } };
};

const fillNext = (
  state: GameState,
  grid: readonly number[],
  solution: readonly number[],
  cleanup: boolean,
): Outcome | undefined => {
  const hint = findHint(grid, solution);
  if (hint?.kind !== 'next') return undefined;

  const { square: index, digit } = hint.placement;
  placeDigit(state, index, digit, cleanup);
  return { filled: index };
};

/** Pencil in every candidate, over any notes already there. */
const fillNotes = (
  state: GameState,
  grid: readonly number[],
): Outcome | undefined => {
  const notes = listCandidates(grid).map((candidates) =>
    candidates.length > MAX_NOTES ? [] : candidates,
  );
  const changed = [...notes.keys()].filter(
    (index) =>
      grid[index] === 0 &&
      notes[index].join() !== state.squares[index].notes.join(),
  );
  if (changed.length === 0) return undefined;

  move(state, changed, (square, index) => {
    writeNotes(square, notes[index]);
  });
  return {};
};

/** Carry out a hint and record it, unless there's nothing to do. */
const applyHint = (
  state: GameState,
  asked: HintKind,
  elapsed: number,
  cleanup: boolean,
): Outcome | undefined => {
  const { puzzle } = state;
  if (!puzzle || isSolved(state)) return undefined;

  const grid = state.squares.map(({ digit }) => digit ?? 0);
  const mistakes = findMistakes(grid, puzzle.solution);

  // Filling in a square is no help on a board that can't be finished.
  const kind = asked === 'single' && mistakes.length > 0 ? 'validate' : asked;

  const help: Record<HintKind, () => Outcome | undefined> = {
    single: () => fillNext(state, grid, puzzle.solution, cleanup),
    validate: () => flag(state, 'validate', mistakes),
    mismatches: () => flag(state, 'mismatches', findMismatches(grid)),
    'auto-notes': () => fillNotes(state, grid),
  };

  const outcome = help[kind]();
  if (outcome) state.hints.push({ kind, elapsed });
  return outcome;
};

/**
 * The player asked for a hint, this far into the game. A single hint turns
 * into a validation if there are mistakes. A digit it fills in comes out of
 * the notes it rules out, unless `cleanup` is off.
 */
export const $hintTaken = defineCommand(
  [$game, $selection, $checkResult],
  ([, write], [, select], [, report]) =>
    (asked: HintKind, elapsed: number, cleanup: boolean = true) => {
      let outcome: Outcome | undefined;
      write((state) => {
        outcome = applyHint(state, asked, elapsed, cleanup);
      });

      if (outcome?.filled !== undefined) {
        select({ kind: 'square', index: outcome.filled });
      }
      if (outcome?.result) report(outcome.result);
    },
);

/** Take a hint now, clearing the notes it rules out if `cleanup` is on. */
export const $takeHint = seq([
  gather([$hintTaken, $clock]),
  task(
    ([hintTaken, clock]: readonly [ValueOf<typeof $hintTaken>, Clock]) =>
      (kind: HintKind, cleanup: boolean): void => {
        hintTaken(kind, clock.read(), cleanup);
      },
  ),
]);
