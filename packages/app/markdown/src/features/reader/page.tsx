import { For, createMemo, type Component } from 'solid-js';
import { useValue } from '@lib/effects/solid';
import { Container, Flex } from '@lib/ui';
import { $preview } from '../preview/preview';
import { parseBlocks, type Block } from '../source/blocks';
import { renderBlock } from './block';

/** The default style: the document in this site's own typography. */
export const ReaderPage: Component = () => {
  const preview = useValue($preview);

  const blocks = createMemo<Block[]>((previous) => {
    const current = preview();
    return current.status === 'live'
      ? parseBlocks(current.document.text, previous)
      : [];
  });

  return (
    <Container as="div" size={3}>
      <Flex as="div" direction="column" gap={4} testId="document">
        <For each={blocks()}>
          {(block) => <For each={block.nodes}>{renderBlock}</For>}
        </For>
      </Flex>
    </Container>
  );
};
