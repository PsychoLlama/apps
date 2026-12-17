import { For } from 'solid-js';
import { Badge, Flex, Text } from '@lib/ui';

/** How many placeholder rows the loading skeleton stands up. */
const SKELETON_ROWS = [0, 1, 2, 3, 4];

/** Placeholder rows shown while the archive read is in flight. */
export const LoadingState = () => (
  <Flex as="ol" direction="column" gap={2} aria-hidden="true">
    <For each={SKELETON_ROWS}>
      {() => (
        <Flex as="li" direction="row" align="baseline" gap={3}>
          <Text as="span" size={1} selectable={false} skeleton>
            00:00:00
          </Text>
          <Badge size={1} skeleton>
            INFO
          </Badge>
          <Text as="span" size={2} selectable={false} skeleton>
            Reading the log archive…
          </Text>
        </Flex>
      )}
    </For>
  </Flex>
);
