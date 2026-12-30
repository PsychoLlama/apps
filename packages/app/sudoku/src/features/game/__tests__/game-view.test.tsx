import { flush } from 'solid-js';
import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { createTestController } from '@lib/effects/testing';
import { generatePuzzle } from '../../engine';
import { $digitEntered, $game, $gameOpened } from '../game';
import { GameView } from '../game-view';
import { freshGame } from './fixtures';

// jsdom has no modal dialogs.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close() {
  this.open = false;
};

const PUZZLE = generatePuzzle({ difficulty: 'beginner', seed: 'view' });
const OPEN = [...PUZZLE.givens.keys()].filter(
  (index) => PUZZLE.givens[index] === 0,
);
const GIVEN = PUZZLE.givens.findIndex((digit) => digit !== 0);
const [FIRST, SECOND] = OPEN;
const ANSWER = PUZZLE.solution[FIRST];

const squareAt = (index: number) =>
  screen.getByTestId(`cell-${Math.floor(index / 9) + 1}-${(index % 9) + 1}`);

/** Render the view with the puzzle in play. */
const mount = () => {
  const effects = createTestController();
  const Effects = effects.createRenderContext();
  const { unmount } = render(() => (
    <Effects>
      <GameView difficulty="beginner" />
    </Effects>
  ));

  effects.use($gameOpened)(freshGame(PUZZLE));
  flush();

  return {
    effects,

    /** Click a button by its test ID. */
    press: (testId: string) => userEvent.click(screen.getByTestId(testId)),

    [Symbol.asyncDispose]: async () => {
      unmount();
      await effects[Symbol.asyncDispose]();
    },
  };
};

describe('GameView', () => {
  it('stays blank while a different game is in play', async () => {
    await using effects = createTestController();
    const Effects = effects.createRenderContext();
    const { unmount } = render(() => (
      <Effects>
        <GameView difficulty="hard" />
      </Effects>
    ));

    effects.use($gameOpened)(freshGame(PUZZLE));
    flush();

    expect(squareAt(GIVEN)).toHaveAccessibleName(/empty$/);
    unmount();
  });

  it('fills in the selected square', async () => {
    await using view = mount();

    await userEvent.click(squareAt(FIRST));
    await view.press(`digit-${ANSWER}`);

    expect(squareAt(FIRST)).toHaveAccessibleName(new RegExp(`: ${ANSWER}$`));
  });

  it('takes out a digit pressed again', async () => {
    await using view = mount();

    await userEvent.click(squareAt(FIRST));
    await view.press('digit-3');
    await view.press('digit-5');
    expect(squareAt(FIRST)).toHaveAccessibleName(/: 5$/);

    await view.press('digit-5');
    expect(squareAt(FIRST)).toHaveAccessibleName(/empty$/);
  });

  it('puts the picked digit in every square pressed', async () => {
    await using view = mount();
    const key = screen.getByTestId('digit-5');

    await userEvent.click(squareAt(FIRST));
    await view.press('digit-3');
    await userEvent.click(squareAt(FIRST));

    await userEvent.click(key);
    await userEvent.click(squareAt(FIRST));
    await userEvent.click(squareAt(SECOND));
    await userEvent.click(squareAt(GIVEN));

    expect(squareAt(FIRST)).toHaveAccessibleName(/: 5$/);
    expect(squareAt(SECOND)).toHaveAccessibleName(/: 5$/);
    expect(key).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(key);
    expect(key).toHaveAttribute('aria-pressed', 'false');
  });

  it('takes digits from the keyboard', async () => {
    await using view = mount();

    await userEvent.click(squareAt(FIRST));
    await userEvent.keyboard('55');
    expect(squareAt(FIRST)).toHaveAccessibleName(/: 5$/);

    await userEvent.keyboard('{Backspace}');
    expect(squareAt(FIRST)).toHaveAccessibleName(/empty$/);

    await view.press('notes');
    await userEvent.keyboard('31');
    expect(squareAt(FIRST)).toHaveAccessibleName(/: notes 1, 3$/);
  });

  it('leaves keyboard shortcuts and open dialogs alone', async () => {
    await using view = mount();

    await userEvent.click(squareAt(FIRST));
    await userEvent.keyboard('5{Control>}3{/Control}');
    await view.press('reset');
    screen.getByTestId('reset-game-cancel').focus();
    await userEvent.keyboard('4');

    expect(squareAt(FIRST)).toHaveAccessibleName(/: 5$/);
  });

  it('pencils in notes when notes are on', async () => {
    await using view = mount();

    await userEvent.click(squareAt(FIRST));
    await view.press('notes');
    await view.press('digit-3');
    await view.press('digit-1');

    expect(squareAt(FIRST)).toHaveAccessibleName(/: notes 1, 3$/);
  });

  it('highlights the digit when the selected square is a given', async () => {
    await using view = mount();
    const digit = (PUZZLE.givens[GIVEN] % 9) + 1;

    await userEvent.click(squareAt(GIVEN));
    await view.press(`digit-${digit}`);

    expect(squareAt(GIVEN)).toHaveAccessibleName(
      new RegExp(`: ${PUZZLE.givens[GIVEN]}$`),
    );
    expect(screen.getByTestId(`digit-${digit}`)).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('can only reset a board with something on it', async () => {
    await using view = mount();
    const reset = screen.getByTestId('reset');
    expect(reset).toBeDisabled();

    await userEvent.click(squareAt(FIRST));
    await view.press('notes');
    await view.press('digit-3');
    expect(reset).toBeEnabled();

    await view.press('undo');
    expect(reset).toBeDisabled();
  });

  it('erases, undoes, and resets', async () => {
    await using view = mount();
    const filled = new RegExp(`: ${ANSWER}$`);

    await userEvent.click(squareAt(FIRST));
    await view.press(`digit-${ANSWER}`);
    await view.press('erase');
    expect(squareAt(FIRST)).toHaveAccessibleName(/empty$/);

    await view.press('undo');
    expect(squareAt(FIRST)).toHaveAccessibleName(filled);

    await view.press('reset');
    expect(squareAt(FIRST)).toHaveAccessibleName(filled);
    await view.press('reset-game-action');
    expect(squareAt(FIRST)).toHaveAccessibleName(/empty$/);
    expect(screen.getByTestId('reset')).toBeDisabled();
  });

  it('fills in and selects a square when asked for a hint', async () => {
    await using view = mount();

    await view.press('hint');
    await view.press('hint-single');

    const [selected] = screen
      .getAllByTestId(/^cell-/)
      .filter((square) => square.getAttribute('aria-pressed') === 'true');
    expect(selected).toHaveAccessibleName(/: \d$/);
    expect(view.effects.use($game).hints).toMatchObject([{ kind: 'single' }]);
  });

  it('flags mistakes until they change', async () => {
    await using view = mount();

    await userEvent.click(squareAt(FIRST));
    await view.press(`digit-${(ANSWER % 9) + 1}`);
    await view.press('hint');
    await view.press('hint-validate');
    expect(squareAt(FIRST)).toHaveAccessibleName(/flagged$/);
    expect(screen.getByRole('status')).toHaveTextContent('1 mistake');

    await view.press('erase');
    expect(squareAt(FIRST)).toHaveAccessibleName(/empty$/);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('says so when a check finds nothing', async () => {
    await using view = mount();

    await view.press('hint');
    await view.press('hint-mismatches');

    expect(screen.getByRole('status')).toHaveTextContent('No mismatches');
  });

  it('swaps the keypad for a way to a new game once solved', async () => {
    await using view = mount();
    const enterDigit = view.effects.use($digitEntered);

    for (const index of OPEN) enterDigit(index, PUZZLE.solution[index]);
    flush();

    expect(screen.getByRole('status')).toHaveTextContent('Solved');
    expect(screen.getByTestId('new-game')).toHaveAttribute('href', '/');
    expect(screen.queryByTestId('digit-1')).toBeNull();
  });
});
