import { Show, type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { Flex } from '@lib/ui';
import type { Difficulty } from '../engine';
import { Board } from './board/board';
import { CheckStatus } from './check-status';
import {
  $digitEntered,
  $game,
  $noteToggled,
  $squareErased,
  isSolved,
  type SquareView,
} from './game';
import { useGameKeys } from './game-keys';
import { Keypad } from './keypad';
import { $notesMode } from './notes-mode';
import {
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

interface GameViewProps {
  /** Which game to show. The board is blank until it's the one in play. */
  difficulty: Difficulty | undefined;
}

/** The board and everything to play it with. */
export const GameView: Component<GameViewProps> = (props) => {
  const game = useValue($game);
  const selection = useValue($selection);
  const notesMode = useValue($notesMode);
  const [selectSquare] = useAction($squareSelected);
  const [selectDigit] = useAction($digitSelected);
  const [clearSelection] = useAction($selectionCleared);
  const [enterDigit] = useAction($digitEntered);
  const [toggleNote] = useAction($noteToggled);
  const [eraseSquare] = useAction($squareErased);

  const ready = () => {
    const { puzzle } = game();
    return puzzle !== undefined && puzzle.difficulty === props.difficulty;
  };

  const squares = () => (ready() ? game().squares : BLANK_SQUARES);
  const selectedDigit = () => selectedDigitOf(selection(), squares());
  const selectedSquare = () => {
    const current = selection();
    return current?.kind === 'square' ? current.index : undefined;
  };

  /** The selected square, if the player can change it. */
  const openSquare = () => {
    const index = selectedSquare();
    const usable = ready() && index !== undefined && !squares()[index].given;
    return usable ? index : undefined;
  };

  /** Puts a digit in a square, or a note when those are on. */
  const writeDigit = (index: number, digit: number) => {
    if (notesMode()) toggleNote(index, digit);
    else enterDigit(index, digit);
  };

  /** As `writeDigit`, but takes the digit out if it's already there. */
  const toggleDigit = (index: number, digit: number) => {
    if (squares()[index].digit === digit) eraseSquare(index);
    else writeDigit(index, digit);
  };

  /** Puts the picked digit in a square. With none picked, picks the square. */
  const pressSquare = (index: number) => {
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

  /** As `pressDigit`, but typing the same digit twice changes nothing. */
  const typeDigit = (digit: number) => {
    const index = openSquare();
    if (index === undefined) selectDigit(digit);
    else writeDigit(index, digit);
  };

  const pressErase = () => {
    const index = openSquare();
    if (index !== undefined) eraseSquare(index);
  };

  useGameKeys({ onDigit: typeDigit, onErase: pressErase });

  return (
    <>
      <Flex as="div" direction="column" class={css.game}>
        <Board
          squares={squares()}
          selectedSquare={selectedSquare()}
          selectedDigit={selectedDigit()}
          onSelect={pressSquare}
        />

        <Show
          when={ready() && isSolved(game())}
          fallback={
            <>
              <CheckStatus />
              <Keypad
                squares={squares()}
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
