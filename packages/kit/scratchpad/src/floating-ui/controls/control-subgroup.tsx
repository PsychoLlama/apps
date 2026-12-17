import type { JSX } from '@solidjs/web';
import { Flex, Heading } from '@lib/ui';

/**
 * A titled run nested inside a `ControlGroup` — a cluster of
 * controls that all configure one part, where repeating that part's name
 * in every label ("Arrow base", "Arrow depth") would be noise.
 */
export const ControlSubgroup = (props: {
  label: string;
  children: JSX.Element;
}) => (
  <Flex as="section" direction="column" gap={5}>
    <Heading as="h3" size={2} selectable={false}>
      {props.label}
    </Heading>
    {props.children}
  </Flex>
);
