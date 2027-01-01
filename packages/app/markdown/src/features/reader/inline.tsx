import { For } from 'solid-js';
import type { JSX } from '@solidjs/web';
import type { PhrasingContent } from 'mdast';
import { Code, Em, Kbd, Link, Strong, Text } from '@lib/ui';
import { imageSource, linkDestination } from '../source/destination';
import * as css from './inline.css';

/** Render content that sits within a line. */
export const renderInline = (node: PhrasingContent): JSX.Element => {
  switch (node.type) {
    case 'text':
      return node.value;
    case 'emphasis':
      return (
        <Em>
          <For each={node.children}>{renderInline}</For>
        </Em>
      );
    case 'strong':
      return (
        <Strong>
          <For each={node.children}>{renderInline}</For>
        </Strong>
      );
    case 'delete':
      return (
        <Text as="del" selectable class={css.deleted}>
          <For each={node.children}>{renderInline}</For>
        </Text>
      );
    case 'inlineCode':
      return <Code color="neutral">{node.value}</Code>;
    case 'kbd':
      return (
        <Kbd selectable>
          <For each={node.children}>{renderInline}</For>
        </Kbd>
      );
    case 'break':
      return <br />;
    case 'link': {
      const href = linkDestination(node.url);
      const content = <For each={node.children}>{renderInline}</For>;
      if (!href) return content;

      // A new tab: leaving would drop the preview, and a page with history
      // can't close itself.
      return (
        <Link
          testId="document-link"
          href={href}
          title={node.title ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          selectable
        >
          {content}
        </Link>
      );
    }

    case 'image': {
      const src = imageSource(node.url);
      if (!src) {
        return (
          <Text as="span" color="lowContrast" selectable>
            {node.alt || node.url}
          </Text>
        );
      }

      return (
        <img
          class={css.image}
          src={src}
          alt={node.alt ?? ''}
          title={node.title ?? undefined}
          width={node.data?.width}
          height={node.data?.width ? undefined : node.data?.height}
        />
      );
    }

    // A tag that isn't supported. Show what was written.
    case 'html':
      return node.value;

    // Resolved by `parseBlocks`.
    case 'linkReference':
    case 'imageReference':
      return null;

    // The parser doesn't have footnotes enabled.
    case 'footnoteReference':
      return null;
  }
};
