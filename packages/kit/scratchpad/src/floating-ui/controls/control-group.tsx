import type { JSX } from '@solidjs/web';
import { Flex, Heading } from '@lib/ui';

/** A titled run of related controls, stacked one per row. */
export const ControlGroup = (props: {
  label: string;
  children: JSX.Element;
}) => (
  <Flex as="section" direction="column" gap={5}>
    <Heading as="h2" size={4} selectable={false}>
      {props.label}
    </Heading>
    {props.children}
  </Flex>
);
