import { onSettled, type Component } from 'solid-js';
import { useNavigate, usePreloadRoute } from '@solidjs/router';
import { useAction, useClientValue, useValue } from '@lib/effects/solid';
import { AlertDialog, Button, Flex, LinkButton } from '@lib/ui';
import { $difficulty, DEFAULT_DIFFICULTY } from './difficulty';
import {
  $newGame,
  $replaceAsked,
  $replaceAskedChanged,
  $replaceGame,
  $unfinished,
} from './new-game';
import * as css from './actions.css';

/** The ways into a game: a new one, or the one left unfinished. */
export const Actions: Component = () => {
  const navigate = useNavigate();
  const preload = usePreloadRoute();
  const difficulty = useClientValue($difficulty, DEFAULT_DIFFICULTY);
  const unfinished = useClientValue($unfinished);
  const asked = useValue($replaceAsked);
  const [ask] = useAction($replaceAskedChanged);
  const [newGame] = useAction($newGame);
  const [replaceGame] = useAction($replaceGame);

  const gamePath = () => `/play/${difficulty()}`;
  const replace = () => replaceGame(difficulty(), () => navigate(gamePath()));

  // "New game" isn't a link, since it may have to ask first. The router only
  // preloads links.
  onSettled(() => {
    preload(gamePath());
  });

  return (
    <Flex as="div" direction="column" gap={3}>
      <Button
        testId="new-game"
        size={3}
        variant="outline"
        color="neutral"
        radius="full"
        onClick={() => newGame(difficulty(), replace)}
      >
        New game
      </Button>

      <LinkButton
        testId="resume"
        href={gamePath()}
        size={3}
        variant="outline"
        color="neutral"
        radius="full"
        class={[
          css.resume,
          { [css.resumable]: unfinished()?.has(difficulty()) === true },
        ]}
      >
        Resume
      </LinkButton>

      <AlertDialog
        testId="replace-game"
        open={asked()}
        onOpenChange={() => ask(false)}
        title="Start a new game?"
        description="Your unfinished game at this difficulty will be deleted."
        actionText="New game"
        color="danger"
        onAction={replace}
      />
    </Flex>
  );
};
