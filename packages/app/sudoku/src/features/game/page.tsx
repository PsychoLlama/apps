import { type Component } from 'solid-js';
import { Frame, FrameBody, SiteHeader } from '@kit/shell';
import { Flex, Heading, Text } from '@lib/ui';

/** The game page. A placeholder until there's a board to play on. */
export const GamePage: Component = () => (
  <Frame>
    <SiteHeader />

    <FrameBody as="section">
      <Flex as="header" direction="column" gap={2}>
        <Heading as="h1" size={6} weight="medium" selectable={false}>
          Sudoku
        </Heading>
        <Text as="p" size={3} color="lowContrast" selectable={false}>
          No puzzles yet.
        </Text>
      </Flex>
    </FrameBody>
  </Frame>
);
