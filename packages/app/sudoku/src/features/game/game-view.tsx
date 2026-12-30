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
import { Keypad } from './keypad';
import { $notesMode } from './notes-mode';
import {
  $digitSelected,
  $selection,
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

  /** Fills in the selected square. With none to fill, picks the digit. */
  const pressDigit = (digit: number) => {
    const index = selectedSquare();
    if (!ready() || index === undefined || squares()[index].given) {
      selectDigit(digit);
    } else if (notesMode()) {
      toggleNote(index, digit);
    } else {
      enterDigit(index, digit);
    }
  };

  const pressErase = () => {
    const index = selectedSquare();
    if (ready() && index !== undefined) eraseSquare(index);
  };

  return (
    <>
      <Flex as="div" direction="column" class={css.game}>
        <Board
          squares={squares()}
          selectedSquare={selectedSquare()}
          selectedDigit={selectedDigit()}
          onSelect={selectSquare}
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
