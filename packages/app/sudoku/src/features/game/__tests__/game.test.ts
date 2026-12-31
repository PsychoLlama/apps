import { flush, snapshot } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { generatePuzzle } from '../../engine';
import {
  $digitEntered,
  $game,
  $gameOpened,
  $gameReset,
  $moveRedone,
  $moveUndone,
  $noteToggled,
  $squareErased,
  isSolved,
} from '../game';
import { freshGame } from './fixtures';

const PUZZLE = generatePuzzle({ difficulty: 'beginner', seed: 'game' });

/** Positions of the squares the player fills in. */
const OPEN = [...PUZZLE.givens.keys()].filter(
  (index) => PUZZLE.givens[index] === 0,
);
const GIVEN = PUZZLE.givens.findIndex((digit) => digit !== 0);
const [FIRST, SECOND] = OPEN;

const startGame = () => {
  const effects = createTestController();
  const game = effects.use($game);

  /** Wraps a command so its writes land right away. */
  const settled =
    <Args extends readonly unknown[]>(publish: (...args: Args) => void) =>
    (...args: Args) => {
      publish(...args);
      flush();
    };

  const actions = {
    open: settled(effects.use($gameOpened)),
    enter: settled(effects.use($digitEntered)),
    note: settled(effects.use($noteToggled)),
    erase: settled(effects.use($squareErased)),
    reset: settled(effects.use($gameReset)),
    undo: settled(effects.use($moveUndone)),
    redo: settled(effects.use($moveRedone)),
  };

  actions.open(freshGame(PUZZLE));

  return {
    game,
    ...actions,
    [Symbol.asyncDispose]: () => effects[Symbol.asyncDispose](),
  };
};

describe('$game', () => {
  it('has no puzzle until a game opens', async () => {
    await using effects = createTestController();
    const game = effects.use($game);

    expect(game.puzzle).toBe(undefined);
    expect(isSolved(game)).toBe(false);
  });

  it('starts from the givens', async () => {
    await using play = startGame();

    expect(play.game.squares.map(({ digit }) => digit ?? 0)).toEqual(
      PUZZLE.givens,
    );
    expect(play.game.squares[GIVEN].given).toBe(true);
    expect(play.game.squares[FIRST].given).toBe(false);
  });

  it('drops the last game when another opens', async () => {
    await using play = startGame();

    play.enter(FIRST, 1);
    play.open(freshGame(PUZZLE));
    expect(play.game.squares[FIRST].digit).toBe(undefined);

    play.undo();
    expect(play.game.squares[FIRST].digit).toBe(undefined);
  });
});

describe('moves', () => {
  it('replaces notes with a digit, and undoes both together', async () => {
    await using play = startGame();

    play.note(FIRST, 4);
    play.note(FIRST, 2);
    expect(play.game.squares[FIRST].notes).toEqual([2, 4]);

    play.enter(FIRST, 7);
    expect(play.game.squares[FIRST]).toMatchObject({ digit: 7, notes: [] });

    play.undo();
    expect(play.game.squares[FIRST]).toMatchObject({
      digit: undefined,
      notes: [2, 4],
    });
  });

  it('rubs a digit out of the notes it rules out, as one move', async () => {
    await using play = startGame();
    const sharesHouse = (left: number, right: number) => {
      const row = (index: number) => Math.floor(index / 9);
      const box = (index: number) =>
        Math.floor(row(index) / 3) * 3 + Math.floor((index % 9) / 3);
      return (
        row(left) === row(right) ||
        left % 9 === right % 9 ||
        box(left) === box(right)
      );
    };
    const near = OPEN.find(
      (index) => index !== FIRST && sharesHouse(FIRST, index),
    )!;
    const far = OPEN.find((index) => !sharesHouse(FIRST, index))!;
    for (const index of [near, far]) {
      play.note(index, 4);
      play.note(index, 7);
    }

    play.enter(FIRST, 7);
    expect(play.game.squares[near].notes).toEqual([4]);
    expect(play.game.squares[far].notes).toEqual([4, 7]);

    play.undo();
    expect(play.game.squares[near].notes).toEqual([4, 7]);
    expect(play.game.squares[FIRST].digit).toBe(undefined);
  });

  it('leaves the notes alone with cleanup off', async () => {
    await using play = startGame();
    const row = Math.floor(FIRST / 9);
    const near = OPEN.find(
      (index) => index !== FIRST && Math.floor(index / 9) === row,
    )!;
    play.note(near, 7);

    play.enter(FIRST, 7, false);

    expect(play.game.squares[FIRST].digit).toBe(7);
    expect(play.game.squares[near].notes).toEqual([7]);
  });

  it('rubs out a note entered twice', async () => {
    await using play = startGame();

    play.note(FIRST, 4);
    play.note(FIRST, 4);

    expect(play.game.squares[FIRST].notes).toEqual([]);
  });

  it('stops at eight notes', async () => {
    await using play = startGame();

    for (let digit = 1; digit <= 9; digit += 1) play.note(FIRST, digit);

    expect(play.game.squares[FIRST].notes).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('leaves a filled square without notes', async () => {
    await using play = startGame();

    play.enter(FIRST, 7);
    play.note(FIRST, 4);

    expect(play.game.squares[FIRST]).toMatchObject({ digit: 7, notes: [] });
  });

  it('erases digits and notes', async () => {
    await using play = startGame();

    play.enter(FIRST, 7);
    play.note(SECOND, 4);
    play.erase(FIRST);
    play.erase(SECOND);

    expect(play.game.squares[FIRST].digit).toBe(undefined);
    expect(play.game.squares[SECOND].notes).toEqual([]);
  });

  it('never changes a given', async () => {
    await using play = startGame();
    const before = PUZZLE.givens[GIVEN];

    play.enter(GIVEN, (before % 9) + 1);
    play.note(GIVEN, 1);
    play.erase(GIVEN);
    play.reset();

    expect(play.game.squares[GIVEN]).toEqual({
      digit: before,
      given: true,
      notes: [],
    });
  });

  it('only counts moves that change something', async () => {
    await using play = startGame();

    play.enter(FIRST, 7);
    play.enter(FIRST, 7);
    play.erase(SECOND);
    play.undo();

    expect(play.game.squares[FIRST].digit).toBe(undefined);
  });

  it('keeps every move sent in one event', async () => {
    await using effects = createTestController();
    const game = effects.use($game);
    const open = effects.use($gameOpened);
    const toggleNote = effects.use($noteToggled);

    open(freshGame(PUZZLE));
    toggleNote(FIRST, 1);
    toggleNote(FIRST, 2);
    flush();

    expect(game.squares[FIRST].notes).toEqual([1, 2]);
    expect(game.moves).toHaveLength(2);
  });

  it('undoes a reset in one go', async () => {
    await using play = startGame();

    play.enter(FIRST, 7);
    play.note(SECOND, 4);
    play.reset();
    expect(play.game.squares[FIRST].digit).toBe(undefined);
    expect(play.game.squares[SECOND].notes).toEqual([]);

    play.undo();
    expect(play.game.squares[FIRST].digit).toBe(7);
    expect(play.game.squares[SECOND].notes).toEqual([4]);
  });

  it('has nothing to undo at the start', async () => {
    await using play = startGame();

    play.undo();

    expect(play.game.squares.map(({ digit }) => digit ?? 0)).toEqual(
      PUZZLE.givens,
    );
  });
});

describe('redo', () => {
  it('brings back undone moves in order, notes and all', async () => {
    await using play = startGame();

    play.note(SECOND, 7);
    play.enter(FIRST, 7);
    play.enter(FIRST, 3);
    const after = structuredClone(snapshot(play.game.squares));

    play.undo();
    play.undo();
    play.undo();
    expect(play.game.squares[SECOND].notes).toEqual([]);

    play.redo();
    expect(play.game.squares[SECOND].notes).toEqual([7]);
    play.redo();
    expect(play.game.squares[FIRST].digit).toBe(7);
    play.redo();
    expect(play.game.squares).toMatchObject(after);

    play.undo();
    expect(play.game.squares[FIRST].digit).toBe(7);
  });

  it('has nothing left after a new move', async () => {
    await using play = startGame();

    play.enter(FIRST, 7);
    play.undo();
    play.enter(SECOND, 4);
    play.redo();

    expect(play.game.squares[FIRST].digit).toBe(undefined);
    expect(play.game.moves).toHaveLength(1);
  });

  it('has nothing left after another game opens', async () => {
    await using play = startGame();

    play.enter(FIRST, 7);
    play.undo();
    play.open(freshGame(PUZZLE));
    play.redo();

    expect(play.game.squares[FIRST].digit).toBe(undefined);
  });
});

describe('isSolved', () => {
  it('needs every square right', async () => {
    await using play = startGame();
    const [last, ...rest] = OPEN;
    const answer = PUZZLE.solution[last];

    for (const index of rest) play.enter(index, PUZZLE.solution[index]);
    expect(isSolved(play.game)).toBe(false);

    play.enter(last, (answer % 9) + 1);
    expect(isSolved(play.game)).toBe(false);

    play.enter(last, answer);
    expect(isSolved(play.game)).toBe(true);
  });
});

describe('a solved game', () => {
  it('stays as it is', async () => {
    await using play = startGame();
    for (const index of OPEN) play.enter(index, PUZZLE.solution[index]);

    play.undo();
    play.erase(FIRST);
    play.reset();
    play.enter(FIRST, (PUZZLE.solution[FIRST] % 9) + 1);

    expect(isSolved(play.game)).toBe(true);
    expect(play.game.moves).toHaveLength(OPEN.length);
  });
});
