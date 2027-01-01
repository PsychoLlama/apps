import { For } from 'solid-js';
import type { JSX } from '@solidjs/web';
import type { RootContent } from 'mdast';
import { Blockquote, Checkbox, Flex, Heading, Separator, Text } from '@lib/ui';
import { renderDetails } from './details';
import { renderInline } from './inline';
import { renderTable } from './table';
import * as css from './block.css';

/** The visual size for each heading depth. */
const HEADING_SIZE = { 1: 7, 2: 6, 3: 5, 4: 4, 5: 3, 6: 2 } as const;

/** Render content that stands on its own: paragraphs, headings, lists. */
export const renderBlock = (node: RootContent): JSX.Element => {
  switch (node.type) {
    case 'paragraph':
      return (
        <Text as="p" size={3} selectable class={css.prose}>
          <For each={node.children}>{renderInline}</For>
        </Text>
      );
    case 'heading':
      return (
        <Heading
          as={`h${node.depth}`}
          size={HEADING_SIZE[node.depth]}
          align={node.data?.align}
          selectable
          class={css.heading}
        >
          <For each={node.children}>{renderInline}</For>
        </Heading>
      );
    case 'blockquote':
      return (
        <Blockquote color="neutral" selectable>
          <Flex as="div" direction="column" gap={4}>
            <For each={node.children}>{renderBlock}</For>
          </Flex>
        </Blockquote>
      );
    case 'list': {
      // One item with a blank line in it spaces out the whole list.
      const loose =
        node.spread || node.children.some((item) => item.spread === true);
      const gap = loose ? 4 : 2;

      const items = (
        <For each={node.children}>
          {(item) => {
            const content = (
              <Flex as="div" direction="column" gap={gap}>
                <For each={item.children}>{renderBlock}</For>
              </Flex>
            );

            // A task's checkbox stands in for its marker.
            return typeof item.checked === 'boolean' ? (
              <Flex as="li" class={css.task}>
                <Flex as="div" gap={2}>
                  <Checkbox
                    testId="task"
                    my={1}
                    aria-label="Task"
                    checked={item.checked}
                    onCheckedChange={() => {}}
                    disabled
                  />
                  {content}
                </Flex>
              </Flex>
            ) : (
              <Flex as="li" class={css.item}>
                {content}
              </Flex>
            );
          }}
        </For>
      );

      return node.ordered ? (
        <Flex
          as="ol"
          start={node.start ?? undefined}
          direction="column"
          gap={gap}
          class={css.list.ordered}
        >
          {items}
        </Flex>
      ) : (
        <Flex as="ul" direction="column" gap={gap} class={css.list.bullet}>
          {items}
        </Flex>
      );
    }

    case 'table':
      return renderTable(node);
    case 'code':
      return (
        <Text as="pre" size={2} selectable class={css.code}>
          <code>{node.value}</code>
        </Text>
      );
    case 'thematicBreak':
      return <Separator decorative={false} size={4} my={2} />;

    case 'details':
      return renderDetails(node);
    case 'aligned':
      return (
        <Flex
          as="div"
          direction="column"
          gap={4}
          class={css.aligned[node.align]}
        >
          <For each={node.children}>{renderBlock}</For>
        </Flex>
      );

    // Tags that aren't supported. Show what was written.
    case 'html':
      return (
        <Text as="pre" size={2} color="lowContrast" selectable class={css.html}>
          {node.value}
        </Text>
      );

    // Only there for references to point at.
    case 'definition':
      return null;

    // Rendered by the list or table they belong to.
    case 'listItem':
    case 'tableRow':
    case 'tableCell':
      return null;

    // Extensions the parser doesn't have enabled.
    case 'footnoteDefinition':
    case 'yaml':
      return null;

    default:
      return renderInline(node);
  }
};
