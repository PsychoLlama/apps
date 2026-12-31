import { onSettled, Show, type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { Flex, Heading, LinkButton } from '@lib/ui';
import { BestTimes } from '../best-times/best-times';
import {
  $bestTimesOpen,
  $bestTimesClosed,
  $ranking,
  $showRanking,
} from '../best-times/show-ranking';
import * as css from './solved.css';

/**
 * Takes the keypad's place once the puzzle is solved. Brings up the best
 * times by itself.
 */
export const Solved: Component = () => {
  const ranking = useValue($ranking);
  const open = useValue($bestTimesOpen);
  const [close] = useAction($bestTimesClosed);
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
          <BestTimes ranking={shown()} open={open()} onClose={() => close()} />
        )}
      </Show>
    </Flex>
  );
};
