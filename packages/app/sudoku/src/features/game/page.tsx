import { type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { Frame, FrameBody } from '@kit/shell';
import { Flex } from '@lib/ui';
import { SudokuHeader } from '../../layout/sudoku-header';
import { Board } from './board/board';
import { SAMPLE_CELLS } from './board/sample';
import { Keypad } from './keypad';
import { Toolbar } from './toolbar';
import {
  $digitSelected,
  $selection,
  $squareSelected,
  selectedDigitOf,
} from './selection';
import * as css from './page.css';

/** The puzzle being played. Shows a sample game until games are real. */
export const GamePage: Component = () => {
  const selection = useValue($selection);
  const [selectSquare] = useAction($squareSelected);
  const [selectDigit] = useAction($digitSelected);

  const selectedDigit = () => selectedDigitOf(selection(), SAMPLE_CELLS);
  const selectedSquare = () => {
    const current = selection();
    return current.kind === 'square' ? current.index : undefined;
  };

  return (
    <Frame>
      <SudokuHeader trail={[{ label: 'Game' }]} />

      <FrameBody>
        <Flex as="div" direction="column" class={css.game}>
          <Board
            cells={SAMPLE_CELLS}
            selectedSquare={selectedSquare()}
            selectedDigit={selectedDigit()}
            onSelect={selectSquare}
          />
          <Keypad
            cells={SAMPLE_CELLS}
            selectedDigit={selectedDigit()}
            onSelect={selectDigit}
          />
        </Flex>

        <Toolbar />
      </FrameBody>
    </Frame>
  );
};
