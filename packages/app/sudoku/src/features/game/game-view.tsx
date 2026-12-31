import { Show, type Component } from 'solid-js';
import { useAction, useClientValue, useValue } from '@lib/effects/solid';
import { getDefaultValue } from '@lib/runtime-config';
import { Flex } from '@lib/ui';
import { matchingDigits, noteCleanup, remainingCounts } from '../../config';
import type { Difficulty } from '../engine';
import {
  $matchingDigits,
  $noteCleanup,
  $remainingCounts,
} from '../preferences/assists';
import { Board } from './board/board';
import { CheckStatus } from './check-status';
import {
  $digitEntered,
  $game,
  $moveRedone,
  $moveUndone,
  $noteToggled,
  $squareErased,
  isSolved,
  type SquareView,
} from './game';
import { useGameKeys } from './game-keys';
import { Keypad } from './keypad';
import { $notesMode } from './notes-mode';
import {
  $cursor,
  $cursorMoved,
  $digitSelected,
  $selection,
  $selectionCleared,
  $squareSelected,
  selectedDigitOf,
} from './selection';
import { Solved } from './solved';
import { Toolbar } from './toolbar';
import * as css from './game-view.css';

/** What the board shows until there's a puzzle. */
const BLANK_SQUARES: readonly SquareView[] = Array.from({ length: 81 }, () => ({
  digit: undefined,
  given: false,
  notes: [],
}));

/** Keeps a row or column on the board. */
const clamp = (place: number) => Math.min(8, Math.max(0, place));

interface GameViewProps {
  /** Which game to show. The board is blank until it's the one in play. */
  difficulty: Difficulty | undefined;
}

/** The board and everything to play it with. */
export const GameView: Component<GameViewProps> = (props) => {
  const game = useValue($game);
  const picked = useValue($selection);
  const cursor = useValue($cursor);
  const notesMode = useValue($notesMode);
  const [moveCursor] = useAction($cursorMoved);
  const [selectSquare] = useAction($squareSelected);
  const [selectDigit] = useAction($digitSelected);
  const [clearSelection] = useAction($selectionCleared);
  const [enterDigit] = useAction($digitEntered);
  const [toggleNote] = useAction($noteToggled);
  const [eraseSquare] = useAction($squareErased);
  const [undo] = useAction($moveUndone);
  const [redo] = useAction($moveRedone);

  // The assists' defaults stand in until the saved choices are read.
  const matching = useClientValue(
    $matchingDigits,
    getDefaultValue(matchingDigits),
  );
  const counts = useClientValue(
    $remainingCounts,
    getDefaultValue(remainingCounts),
  );
  const cleanup = useClientValue($noteCleanup, getDefaultValue(noteCleanup));

  let board!: HTMLElement;

  const ready = () => {
    const { puzzle } = game();
    return puzzle !== undefined && puzzle.difficulty === props.difficulty;
  };

  const solved = () => ready() && isSolved(game());

  /** What's picked. Nothing is once the puzzle is solved. */
  const selection = () => (solved() ? undefined : picked());

  const squares = () => (ready() ? game().squares : BLANK_SQUARES);
  const selectedDigit = () => selectedDigitOf(selection(), squares());
  const selectedSquare = () => {
    const current = selection();
    return current?.kind === 'square' ? current.index : undefined;
  };

  /** Where the keyboard is on the board, focused or not. */
  const currentSquare = () => selectedSquare() ?? cursor();

  /** Whether the player can change a square. */
  const isOpen = (index: number) => ready() && !squares()[index].given;

  /** The selected square, if the player can change it. */
  const openSquare = () => {
    const index = selectedSquare();
    return index !== undefined && isOpen(index) ? index : undefined;
  };

  /**
   * The square that typing goes to: the one with a focus ring, or else the
   * selected one. A square that was only clicked has no ring.
   */
  const typingSquare = () => {
    const index = [...board.children].findIndex((square) =>
      square.matches(':focus-visible'),
    );
    return index === -1 ? selectedSquare() : index;
  };

  /** Puts a digit in a square, or a note when those are on. */
  const writeDigit = (index: number, digit: number) => {
    if (notesMode()) toggleNote(index, digit);
    else enterDigit(index, digit, cleanup().enabled);
  };

  /** As `writeDigit`, but takes the digit out if it's already there. */
  const toggleDigit = (index: number, digit: number) => {
    if (squares()[index].digit === digit) eraseSquare(index);
    else writeDigit(index, digit);
  };

  /** Puts the picked digit in a square. With none picked, picks the square. */
  const pressSquare = (index: number) => {
    if (solved()) return;
    const current = selection();

    if (current?.kind === 'digit') {
      if (ready() && !squares()[index].given) toggleDigit(index, current.digit);
    } else if (current?.index === index) {
      clearSelection();
    } else {
      selectSquare(index);
    }
  };

  /** Fills in the selected square. With none to fill, picks the digit. */
  const pressDigit = (digit: number) => {
    const index = openSquare();
    const current = selection();

    if (index !== undefined) toggleDigit(index, digit);
    else if (current?.kind === 'digit' && current.digit === digit) {
      clearSelection();
    } else selectDigit(digit);
  };

  /**
   * Fills in the square being typed on, or picks the digit if there's
   * none. Typing the same digit twice changes nothing.
   */
  const typeDigit = (digit: number) => {
    const index = typingSquare();
    if (index === undefined) selectDigit(digit);
    else if (isOpen(index)) writeDigit(index, digit);
  };

  const typeErase = () => {
    const index = typingSquare();
    if (index !== undefined && isOpen(index)) eraseSquare(index);
  };

  /**
   * Moves focus around the board, stopping at its edges. The selection
   * comes along, unless it's a digit, which stays picked.
   */
  const moveFocus = (rows: number, columns: number) => {
    const from = currentSquare();
    const onBoard =
      selectedSquare() !== undefined || board.contains(document.activeElement);

    // Coming from elsewhere, the first press only shows where it is.
    const row = Math.floor(from / 9) + (onBoard ? rows : 0);
    const column = (from % 9) + (onBoard ? columns : 0);
    const next = clamp(row) * 9 + clamp(column);

    if (selection()?.kind !== 'digit') selectSquare(next);
    const square = board.children[next];
    if (square instanceof HTMLElement) square.focus();
  };

  const pressErase = () => {
    const index = openSquare();
    if (index !== undefined) eraseSquare(index);
  };

  useGameKeys({
    onDigit: typeDigit,
    onErase: typeErase,
    onMove: moveFocus,
    onUndo: () => {
      if (ready()) undo();
    },
    onRedo: () => {
      if (ready()) redo();
    },
  });

  return (
    <>
      <Flex as="div" direction="column" class={css.game}>
        <Board
          squares={squares()}
          selectedSquare={selectedSquare()}
          matchedDigit={matching().enabled ? selectedDigit() : undefined}
          tabStop={currentSquare()}
          solved={solved()}
          ref={(element) => {
            board = element;
          }}
          onFocus={moveCursor}
          onSelect={pressSquare}
        />

        <Show
          when={solved()}
          fallback={
            <>
              <CheckStatus />
              <Keypad
                squares={
                  ready() && counts().enabled ? game().squares : undefined
                }
                selectedDigit={selectedDigit()}
                onPress={pressDigit}
                onErase={pressErase}
              />
            </>
          }
        >
          <Solved />
        </Show>
      </Flex>

      <Toolbar />
    </>
  );
};
