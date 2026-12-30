import { type Component } from 'solid-js';
import { Flex, Heading, LinkButton } from '@lib/ui';
import * as css from './solved.css';

/** Takes the keypad's place once the puzzle is solved. */
export const Solved: Component = () => (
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
  </Flex>
);
