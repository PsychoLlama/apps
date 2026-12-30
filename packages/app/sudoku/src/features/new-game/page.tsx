import { type Component } from 'solid-js';
import { Frame, FrameBody, SiteHeader } from '@kit/shell';
import { Flex, Heading } from '@lib/ui';
import { Actions } from './actions';
import { DifficultyPicker } from './difficulty-picker';
import * as css from './page.css';

/** The home page: pick a difficulty and start, or resume the last game. */
export const NewGamePage: Component = () => (
  <Frame>
    <SiteHeader />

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
