import { Show, type Component } from 'solid-js';
import { useValue } from '@lib/effects/solid';
import { Button, Flex, LinkButton } from '@lib/ui';
import { $difficulty } from './difficulty';

interface ActionsProps {
  /** Whether there's an unfinished game to go back to. */
  resumable: boolean;
}

/** The ways into a game. */
export const Actions: Component<ActionsProps> = (props) => {
  const difficulty = useValue($difficulty);

  return (
    <Flex as="div" direction="column" gap={3}>
      <LinkButton
        testId="new-game"
        href={`/play/${difficulty()}`}
        size={3}
        variant="outline"
        color="neutral"
        radius="full"
      >
        New game
      </LinkButton>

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
};
