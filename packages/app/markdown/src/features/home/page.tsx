import { type Component } from 'solid-js';
import { Frame, FrameBody } from '@kit/shell';
import { Flex, Heading, Text } from '@lib/ui';
import IconConstruction from 'virtual:icons/noto/construction';
import { MarkdownHeader } from '../../layout/markdown-header';

/** The landing page. Under construction. */
export const HomePage: Component = () => (
  <Frame>
    <MarkdownHeader />

    <FrameBody as="section">
      <Flex
        as="header"
        direction="column"
        align="center"
        justify="center"
        gap={3}
        grow
      >
        <Flex as="div" align="center" justify="center" gap={3}>
          <IconConstruction width="32" height="32" aria-hidden="true" />
          <Heading as="h1" size={7} align="center" selectable={false}>
            Work in Progress
          </Heading>
          <IconConstruction width="32" height="32" aria-hidden="true" />
        </Flex>
        <Text as="p" size={3} color="lowContrast" selectable={false}>
          Go away.
        </Text>
      </Flex>
    </FrameBody>
  </Frame>
);
