import { flush } from 'solid-js';
import { render, screen, within } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { reactive, task } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import { generatePuzzle } from '../../engine';
import {
  $matchingDigits,
  $noteCleanup,
  $remainingCounts,
} from '../../preferences/assists';
import { $digitEntered, $game, $gameOpened } from '../game';
import { listSolved, type SavedGame } from '../../saves/games-db';
import { freshProgress } from '../../saves/progress';
import { GameView } from '../game-view';
import * as cellCss from '../board/cell.css';
import { freshGame } from './fixtures';

vi.mock('../../saves/games-db');

// jsdom has no modal dialogs.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close() {
  this.open = false;
};

// Nor does it lay anything out, so there's nothing to observe.
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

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
const mount = ({ assists = true } = {}) => {
  const effects = createTestController();
  for (const $assist of [$matchingDigits, $remainingCounts, $noteCleanup]) {
    effects.replace(
      $assist,
      task(async () => reactive(() => ({ enabled: assists }))),
    );
  }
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

beforeEach(() => {
  vi.mocked(listSolved).mockResolvedValue([]);
});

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
    expect(screen.getByTestId('digit-1')).toHaveAccessibleName('1');
    expect(screen.getByTestId('digit-1').textContent).toBe('1');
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

  it('moves the selection with the arrow keys, up to the edges', async () => {
    await using view = mount();

    await userEvent.click(squareAt(0));
    await userEvent.keyboard('{ArrowUp}{ArrowLeft}');
    expect(squareAt(0)).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}{ArrowRight}{ArrowRight}');
    expect(squareAt(11)).toHaveFocus();
    expect(squareAt(11)).toHaveAttribute('aria-pressed', 'true');
    expect(view.effects.use($game).moves).toHaveLength(0);
  });

  it('keeps the picked digit while moving, and places it', async () => {
    await using view = mount();
    const key = screen.getByTestId('digit-5');

    await userEvent.click(key);
    await userEvent.keyboard('{ArrowDown}');
    expect(squareAt(0)).toHaveFocus();

    const down = '{ArrowDown}'.repeat(Math.floor(FIRST / 9));
    const right = '{ArrowRight}'.repeat(FIRST % 9);
    await userEvent.keyboard(`${down}${right}{Enter}`);

    expect(squareAt(FIRST)).toHaveAccessibleName(/: 5$/);
    expect(key).toHaveAttribute('aria-pressed', 'true');
    expect(view.effects.use($game).moves).toHaveLength(1);
  });

  it('is a single stop for Tab', async () => {
    await using view = mount();
    const stops = () =>
      screen.getAllByTestId(/^cell-/).filter((cell) => cell.tabIndex === 0);
    expect(stops()).toEqual([squareAt(0)]);

    await userEvent.click(squareAt(SECOND));
    expect(stops()).toEqual([squareAt(SECOND)]);

    // Typing goes to the square Tab lands on, selected or not.
    await userEvent.click(squareAt(SECOND));
    await userEvent.tab({ shift: true });
    await userEvent.tab();
    await userEvent.keyboard('5');
    expect(squareAt(SECOND)).toHaveAccessibleName(/: 5$/);
    expect(view.effects.use($game).moves).toHaveLength(1);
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

  it('undoes and redoes from the keyboard', async () => {
    await using view = mount();
    await userEvent.click(squareAt(FIRST));
    await userEvent.keyboard('5');

    await userEvent.keyboard('{Control>}z{/Control}');
    expect(squareAt(FIRST)).toHaveAccessibleName(/empty$/);
    await userEvent.keyboard('{Control>}{Shift>}Z{/Shift}{/Control}');
    expect(squareAt(FIRST)).toHaveAccessibleName(/: 5$/);

    await userEvent.keyboard('{Meta>}z{/Meta}');
    expect(squareAt(FIRST)).toHaveAccessibleName(/empty$/);
    await userEvent.keyboard('{Control>}y{/Control}');
    expect(squareAt(FIRST)).toHaveAccessibleName(/: 5$/);

    await view.press('reset');
    screen.getByTestId('reset-game-cancel').focus();
    await userEvent.keyboard('{Control>}z{/Control}');
    expect(squareAt(FIRST)).toHaveAccessibleName(/: 5$/);
  });

  it('drops what a check found once its square is undone', async () => {
    await using view = mount();
    await userEvent.click(squareAt(FIRST));
    await userEvent.keyboard(`${(ANSWER % 9) + 1}`);
    await view.press('hint');
    await view.press('hint-validate');
    expect(screen.getByRole('status')).toHaveTextContent('1 mistake');

    await view.press('undo');
    await userEvent.keyboard('{Control>}y{/Control}');

    expect(squareAt(FIRST)).not.toHaveAccessibleName(/flagged$/);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('highlights copies of the selected digit, if asked to', async () => {
    const digit = PUZZLE.givens[GIVEN];
    const copy = PUZZLE.givens.lastIndexOf(digit);

    {
      await using view = mount();
      await view.press(`digit-${digit}`);
      expect(squareAt(copy).firstElementChild).toHaveClass(
        cellCss.highlight.match,
      );
    }

    await using view = mount({ assists: false });
    await view.press(`digit-${digit}`);
    await vi.waitFor(() =>
      expect(squareAt(copy).firstElementChild).not.toHaveClass(
        cellCss.highlight.match,
      ),
    );
    expect(screen.getByTestId(`digit-${digit}`)).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('counts the digits left, if asked to', async () => {
    {
      await using view = mount();
      await view.press('digit-1');
      expect(screen.getByTestId('digit-1')).toHaveAccessibleName(/remaining$/);
    }

    await using view = mount({ assists: false });
    await view.press('digit-1');
    await vi.waitFor(() =>
      expect(screen.getByTestId('digit-1')).toHaveAccessibleName('1'),
    );
  });

  it('keeps notes a digit rules out with cleanup off', async () => {
    await using view = mount({ assists: false });
    await vi.waitFor(() =>
      expect(screen.getByTestId('digit-1')).toHaveAccessibleName('1'),
    );
    const near = OPEN.find(
      (index) =>
        index !== FIRST && Math.floor(index / 9) === Math.floor(FIRST / 9),
    )!;

    await userEvent.click(squareAt(near));
    await view.press('notes');
    await view.press('digit-5');
    await view.press('notes');
    await userEvent.click(squareAt(FIRST));
    await view.press('digit-5');

    expect(squareAt(FIRST)).toHaveAccessibleName(/: 5$/);
    expect(squareAt(near)).toHaveAccessibleName(/: notes 5$/);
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

    expect(screen.getByRole('region', { name: 'Solved' })).toBeVisible();
    expect(screen.getByTestId('new-game')).toHaveAttribute('href', '/');
    expect(screen.queryByTestId('digit-1')).toBeNull();
  });

  it('brings up the best times once solved, until dismissed', async () => {
    const saved = (id: number, elapsed: number): SavedGame => ({
      ...freshProgress(PUZZLE),
      id,
      elapsed,
      status: 'solved',
      puzzle: PUZZLE,
      startedAt: 0,
      updatedAt: 0,
    });
    vi.mocked(listSolved).mockResolvedValue([saved(1, 65_000), saved(2, 7000)]);
    await using view = mount();

    const enterDigit = view.effects.use($digitEntered);
    for (const index of OPEN) enterDigit(index, PUZZLE.solution[index]);
    flush();

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('row', { current: true }),
    ).toHaveTextContent('1:05');

    await view.press('best-times-close');
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('leaves nothing selected once solved', async () => {
    await using view = mount();
    const [last, ...rest] = OPEN;
    const enterDigit = view.effects.use($digitEntered);
    for (const index of rest) enterDigit(index, PUZZLE.solution[index]);
    flush();

    await userEvent.click(squareAt(last));
    expect(squareAt(last)).toHaveAttribute('aria-pressed', 'true');
    await view.press(`digit-${PUZZLE.solution[last]}`);
    expect(squareAt(last)).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(squareAt(GIVEN));
    expect(squareAt(GIVEN)).toHaveAttribute('aria-pressed', 'false');
  });
});
