import { type Component } from 'solid-js';
import { Frame, FrameBody, SiteHeader } from '@kit/shell';
import { Flex, Heading, Text } from '@lib/ui';

/** The landing page. A placeholder until there's a preview to explain. */
export const HomePage: Component = () => (
  <Frame>
    <SiteHeader />

    <FrameBody as="section">
      <Flex as="header" direction="column" gap={2}>
        <Heading as="h1" size={6} weight="medium" selectable={false}>
          Markdown
        </Heading>
        <Text as="p" size={3} color="lowContrast" selectable={false}>
          No previews yet.
        </Text>
      </Flex>
    </FrameBody>
  </Frame>
);
