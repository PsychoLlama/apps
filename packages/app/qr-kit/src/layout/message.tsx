import { type Component } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { Flex, Heading, Text } from '@lib/ui';

interface MessageProps {
  /** The headline. */
  title: string;

  /** A sentence or two under the headline. */
  children: JSX.Element;
}

/** A centered headline with a short explanation under it. */
export const Message: Component<MessageProps> = (props) => (
  <Flex as="header" direction="column" align="center" gap={2}>
    <Heading as="h1" size={6} weight="medium" align="center" selectable={false}>
      {props.title}
    </Heading>
    <Text as="p" size={3} color="lowContrast" align="center" selectable={false}>
      {props.children}
    </Text>
  </Flex>
);
