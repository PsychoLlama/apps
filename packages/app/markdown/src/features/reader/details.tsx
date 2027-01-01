import { For } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { Flex, Text } from '@lib/ui';
import IconChevron from 'virtual:icons/mdi/chevron-right';
import type { Details } from '../source/html';
import { renderBlock } from './block';
import { renderInline } from './inline';
import * as css from './details.css';

// Sections the reader has opened or closed, by summary. An edit inside one
// renders it again, and it should stay how they left it.
const toggled = new Map<string, boolean>();

/** Render a section the reader can open and close. */
export const renderDetails = (node: Details): JSX.Element => {
  const key = JSON.stringify(node.summary);

  return (
    <Flex
      as="details"
      direction="column"
      class={css.details}
      open={toggled.get(key) ?? node.open}
    >
      <Flex
        as="summary"
        align="start"
        gap={1}
        class={css.summary}
        onClick={(event) => {
          // Runs before it toggles.
          const details = event.currentTarget.parentElement;
          toggled.set(key, !details?.hasAttribute('open'));
        }}
      >
        <IconChevron class={css.chevron} />
        <Text as="span" size={3} selectable>
          {node.summary.length > 0 ? (
            <For each={node.summary}>{renderInline}</For>
          ) : (
            'Details'
          )}
        </Text>
      </Flex>
      <Flex as="div" direction="column" gap={4} class={css.content}>
        <For each={node.children}>{renderBlock}</For>
      </Flex>
    </Flex>
  );
};
