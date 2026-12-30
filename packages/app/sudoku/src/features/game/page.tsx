import { type Component } from 'solid-js';
import { Frame, FrameBody } from '@kit/shell';
import { Flex } from '@lib/ui';
import { SudokuHeader } from '../../layout/sudoku-header';
import { Board } from './board/board';
import { SAMPLE_CELLS, SAMPLE_SELECTED } from './board/sample';
import { Keypad } from './keypad';
import * as css from './page.css';

/** The puzzle being played. Shows a sample game until games are real. */
export const GamePage: Component = () => (
  <Frame>
    <SudokuHeader trail={[{ label: 'Easy' }]} />

    <FrameBody>
      <Flex as="div" direction="column" class={css.game}>
        <Board cells={SAMPLE_CELLS} selected={SAMPLE_SELECTED} />
        <Keypad cells={SAMPLE_CELLS} />
      </Flex>
    </FrameBody>
  </Frame>
);
