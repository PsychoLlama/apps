import { Show, type Component } from 'solid-js';
import { Button, Flex } from '@lib/ui';

interface ActionsProps {
  /** Whether there's an unfinished game to go back to. */
  resumable: boolean;
}

/** The ways into a game. */
export const Actions: Component<ActionsProps> = (props) => (
  <Flex as="div" direction="column" gap={3}>
    <Button
      testId="new-game"
      size={3}
      variant="outline"
      color="neutral"
      radius="full"
    >
      New game
    </Button>

    <Show when={props.resumable}>
      <Button
        testId="resume"
        size={3}
        variant="outline"
        color="neutral"
        radius="full"
      >
        Resume
      </Button>
    </Show>
  </Flex>
);
