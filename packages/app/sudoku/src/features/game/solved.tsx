import { onSettled, Show, type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { Button, Flex, Heading, LinkButton } from '@lib/ui';
import { BestTimes } from '../best-times/best-times';
import {
  $bestTimesOpen,
  $bestTimesToggled,
  $ranking,
  $showRanking,
} from '../best-times/show-ranking';
import * as css from './solved.css';

/**
 * Takes the keypad's place once the puzzle is solved. Brings up the best
 * times by itself, and again when asked.
 */
export const Solved: Component = () => {
  const ranking = useValue($ranking);
  const open = useValue($bestTimesOpen);
  const [toggle] = useAction($bestTimesToggled);
  const [showRanking] = useAction($showRanking);

  onSettled(() => {
    showRanking();
  });

  return (
    <Flex
      as="section"
      aria-label="Solved"
      direction="column"
      align="center"
      justify="center"
      gap={4}
      class={css.solved}
    >
      <Heading as="h2" size={6} role="status" selectable={false}>
        Solved
      </Heading>

      <Flex as="div" justify="center" gap={3}>
        <LinkButton
          testId="new-game"
          href="/"
          size={3}
          variant="outline"
          color="neutral"
          radius="full"
        >
          New game
        </LinkButton>

        <Show when={ranking()}>
          {(shown) => (
            <>
              <Button
                testId="show-best-times"
                size={3}
                variant="outline"
                color="neutral"
                radius="full"
                onClick={() => toggle(true)}
              >
                Best times
              </Button>

              <BestTimes
                ranking={shown()}
                open={open()}
                onClose={() => toggle(false)}
              />
            </>
          )}
        </Show>
      </Flex>
    </Flex>
  );
};
