import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { generatePuzzle } from '../../engine';
import {
  $digitEntered,
  $game,
  $gameOpened,
  $moveUndone,
  $noteToggled,
  isSolved,
  type HintKind,
} from '../game';
import { $selection } from '../selection';
import { $checkResult, $hintTaken } from '../take-hint';
import { freshGame } from './fixtures';

const PUZZLE = generatePuzzle({ difficulty: 'beginner', seed: 'hints' });
const { givens, solution } = PUZZLE;
const OPEN = [...givens.keys()].filter((index) => givens[index] === 0);
const [FIRST, SECOND] = OPEN;

const wrong = (index: number) => (solution[index] % 9) + 1;

/** An open square, and a given that shares its row. */
const CLASH = OPEN.map((index) => {
  const row = Math.floor(index / 9) * 9;
  const given = givens.findIndex(
    (digit, other) => digit !== 0 && other >= row && other < row + 9,
  );
  return { index, given };
}).find(({ given }) => given !== -1)!;

const startGame = () => {
  const effects = createTestController();
  const game = effects.use($game);
  const selection = effects.use($selection);
  const result = effects.use($checkResult);
  const open = effects.use($gameOpened);
  const enter = effects.use($digitEntered);
  const note = effects.use($noteToggled);
  const undo = effects.use($moveUndone);
  const take = effects.use($hintTaken);

  open(freshGame(PUZZLE));
  flush();

  return {
    game,
    selection,
    result,
    enter: (index: number, digit: number) => {
      enter(index, digit);
      flush();
    },
    note: (index: number, digit: number) => {
      note(index, digit);
      flush();
    },
    undo: () => {
      undo();
      flush();
    },
    take: (kind: HintKind, cleanup?: boolean) => {
      take(kind, 1000, cleanup);
      flush();
    },
    flagged: () =>
      [...game.squares.keys()].filter((index) => game.squares[index].flagged),
    [Symbol.asyncDispose]: () => effects[Symbol.asyncDispose](),
  };
};

describe('a single hint', () => {
  it('fills in a square and selects it, as one move', async () => {
    await using play = startGame();

    play.take('single');

    const [index] = OPEN.filter(
      (open) => play.game.squares[open].digit !== undefined,
    );
    expect(play.game.squares[index].digit).toBe(solution[index]);
    expect(play.selection()).toEqual({ kind: 'square', index });
    expect(play.game.hints).toEqual([{ kind: 'single', elapsed: 1000 }]);

    play.undo();
    expect(play.game.squares[index].digit).toBe(undefined);
  });

  it('only clears the notes it rules out with cleanup on', async () => {
    /** How many notes a hint clears beyond the square it fills in. */
    const countCleared = async (cleanup: boolean) => {
      await using play = startGame();
      play.take('auto-notes');
      const before = play.game.squares.map(({ notes }) => notes.length);

      play.take('single', cleanup);

      return play.game.squares.filter(
        ({ digit, notes }, index) =>
          digit === undefined && notes.length < before[index],
      ).length;
    };

    expect(await countCleared(true)).toBeGreaterThan(0);
    expect(await countCleared(false)).toBe(0);
  });

  it('validates instead when there are mistakes', async () => {
    await using play = startGame();
    play.enter(FIRST, wrong(FIRST));

    play.take('single');

    expect(play.flagged()).toEqual([FIRST]);
    expect(play.game.moves).toHaveLength(1);
    expect(play.game.hints).toMatchObject([{ kind: 'validate' }]);
  });

  it('can finish the game, then has nothing to add', async () => {
    await using play = startGame();

    OPEN.forEach(() => play.take('single'));
    expect(isSolved(play.game)).toBe(true);

    play.take('single');
    play.take('validate');
    expect(play.game.hints).toHaveLength(OPEN.length);
  });
});

describe('validate', () => {
  it('flags every mistake, and only clears the ones that change', async () => {
    await using play = startGame();
    play.enter(FIRST, wrong(FIRST));
    play.enter(SECOND, wrong(SECOND));

    play.take('validate');
    expect(play.flagged()).toEqual([FIRST, SECOND]);
    expect(play.result()).toMatchObject({ kind: 'validate', count: 2 });

    play.enter(FIRST, solution[FIRST]);
    expect(play.flagged()).toEqual([SECOND]);

    play.undo();
    expect(play.flagged()).toEqual([SECOND]);
  });

  it('reports a board without mistakes', async () => {
    await using play = startGame();

    play.take('validate');

    expect(play.result()).toMatchObject({ kind: 'validate', count: 0 });
    expect(play.game.hints).toMatchObject([{ kind: 'validate' }]);
  });
});

describe('mismatches', () => {
  it("flags the player's digit, and not the given it repeats", async () => {
    await using play = startGame();
    play.enter(CLASH.index, givens[CLASH.given]);

    play.take('mismatches');

    expect(play.flagged()).toEqual([CLASH.index]);
    expect(play.game.squares[CLASH.index].digit).toBe(givens[CLASH.given]);
  });
});

describe('a solved board', () => {
  it('has no flags left, even on right digits that clashed', async () => {
    await using play = startGame();

    // A right digit, and a wrong copy of it elsewhere in its row.
    const pair = OPEN.flatMap((right) =>
      OPEN.filter(
        (other) =>
          other !== right && Math.floor(other / 9) === Math.floor(right / 9),
      ).map((other) => [right, other] as const),
    )[0];
    const [right, other] = pair;
    play.enter(right, solution[right]);
    play.enter(other, solution[right]);
    play.take('mismatches');
    expect(play.flagged()).toContain(right);

    for (const index of OPEN) play.enter(index, solution[index]);

    expect(isSolved(play.game)).toBe(true);
    expect(play.flagged()).toEqual([]);
  });
});

describe('auto-notes', () => {
  it('pencils in the candidates over old notes, as one move', async () => {
    await using play = startGame();
    play.note(FIRST, 1);
    const before = play.game.squares[FIRST].notes.slice();

    play.take('auto-notes');
    for (const index of OPEN) {
      expect(play.game.squares[index].notes).toContain(solution[index]);
    }

    play.undo();
    expect(play.game.squares[FIRST].notes).toEqual(before);
    expect(play.game.squares[SECOND].notes).toEqual([]);
  });

  // Replacing the list would redraw every note in the square.
  it('edits the notes in place', async () => {
    await using play = startGame();
    play.take('auto-notes');
    const index = OPEN.find(
      (open) => play.game.squares[open].notes.length > 2,
    )!;
    const { notes } = play.game.squares[index];
    const before = [...notes];

    play.note(index, before[1]);
    expect(notes).toEqual(before.toSpliced(1, 1));
    play.take('auto-notes');
    expect(notes).toEqual(before);
    play.undo();
    expect(notes).toEqual(before.toSpliced(1, 1));
    play.note(index, before[1]);
    expect(notes).toEqual(before);

    expect(play.game.squares[index].notes).toBe(notes);
  });

  it('stays up to date as squares are filled in', async () => {
    await using play = startGame();
    play.take('auto-notes');

    play.enter(FIRST, solution[FIRST]);
    play.take('single');
    play.take('single');

    // Nothing left for it to change.
    const moves = play.game.moves.length;
    play.take('auto-notes');
    expect(play.game.moves).toHaveLength(moves);
  });

  it("doesn't count when it changes nothing", async () => {
    await using play = startGame();

    play.take('auto-notes');
    play.take('auto-notes');

    expect(play.game.moves).toHaveLength(1);
    expect(play.game.hints).toHaveLength(1);
  });
});
