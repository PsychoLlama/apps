import { type Component } from 'solid-js';
import { Frame, FrameBody } from '@kit/shell';
import { Flex, Heading } from '@lib/ui';
import { SudokuHeader } from '../../layout/sudoku-header';
import { Actions } from './actions';
import { DifficultyPicker } from './difficulty-picker';
import * as css from './page.css';

/** The home page: pick a difficulty and start, or resume the last game. */
export const NewGamePage: Component = () => (
  <Frame>
    <SudokuHeader />

    <FrameBody>
      <Flex as="section" direction="column" gap={5} class={css.menu}>
        <Heading as="h1" size={8} align="center" selectable={false}>
          Sudoku
        </Heading>

        <DifficultyPicker />

        {/* Always on until games are saved, to show both buttons. */}
        <Actions resumable />
      </Flex>
    </FrameBody>
  </Frame>
);
