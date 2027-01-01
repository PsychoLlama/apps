import { For, type Component } from 'solid-js';
import { Container, Flex, Heading, Text } from '@lib/ui';
import * as css from './document-skeleton.css';

const PARAGRAPHS = [
  ['long', 'medium', 'short'],
  ['medium', 'long', 'long', 'short'],
  ['long', 'short'],
] as const;

/** A document's rough shape, shown until the real one arrives. */
export const DocumentSkeleton: Component = () => (
  <Container as="div" size={3}>
    <Flex
      as="section"
      role="status"
      aria-label="Connecting to your editor"
      direction="column"
      gap={5}
    >
      <Heading
        as="h1"
        size={7}
        selectable={false}
        skeleton
        class={css.line.title}
      >
        &nbsp;
      </Heading>

      <For each={PARAGRAPHS}>
        {(lines) => (
          <Flex as="div" direction="column" gap={2}>
            <For each={lines}>
              {(length) => (
                <Text
                  as="p"
                  size={3}
                  selectable={false}
                  skeleton
                  class={css.line[length]}
                >
                  &nbsp;
                </Text>
              )}
            </For>
          </Flex>
        )}
      </For>
    </Flex>
  </Container>
);
