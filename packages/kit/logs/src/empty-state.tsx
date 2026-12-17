import { Callout, Text } from '@lib/ui';

/** Shown when the archive read resolved but there's nothing in it. */
export const EmptyState = () => (
  <Callout color="neutral">
    <Text as="span" size={2} selectable={false}>
      No logs found.
    </Text>
  </Callout>
);
