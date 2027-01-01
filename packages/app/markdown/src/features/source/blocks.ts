/**
 * Parses Markdown into the top-level blocks a style renders. Styles get
 * syntax trees and never see source text or HTML strings.
 *
 * @module
 */

import type { Definition, Nodes, RootContent } from 'mdast';
import { fromMarkdown, type Options } from 'mdast-util-from-markdown';
import { gfmAutolinkLiteralFromMarkdown } from 'mdast-util-gfm-autolink-literal';
import { gfmStrikethroughFromMarkdown } from 'mdast-util-gfm-strikethrough';
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table';
import { gfmTaskListItemFromMarkdown } from 'mdast-util-gfm-task-list-item';
import { gfmAutolinkLiteral } from 'micromark-extension-gfm-autolink-literal';
import { gfmStrikethrough } from 'micromark-extension-gfm-strikethrough';
import { gfmTable } from 'micromark-extension-gfm-table';
import { gfmTaskListItem } from 'micromark-extension-gfm-task-list-item';
import { groupByTags, interpretBlocks, interpretInline } from './html';

/** GitHub's additions to CommonMark, except footnotes. */
const GITHUB_FLAVORED: Options = {
  extensions: [
    gfmAutolinkLiteral(),
    gfmStrikethrough(),
    gfmTable(),
    gfmTaskListItem(),
  ],
  mdastExtensions: [
    gfmAutolinkLiteralFromMarkdown(),
    gfmStrikethroughFromMarkdown(),
    gfmTableFromMarkdown(),
    gfmTaskListItemFromMarkdown(),
  ],
};

/** A top-level piece of a document: a paragraph, a heading, a list. */
export interface Block {
  /**
   * Its syntax trees, usually one. Reference-style links and images are
   * resolved, and supported HTML is interpreted.
   */
  nodes: RootContent[];

  /** Equal for two blocks only if they render the same. */
  fingerprint: string;
}

/** The definitions in a tree, by identifier. The first of each wins. */
const collectDefinitions = (
  node: Nodes,
  found = new Map<string, Definition>(),
): Map<string, Definition> => {
  if (node.type === 'definition' && !found.has(node.identifier)) {
    found.set(node.identifier, node);
  }

  if ('children' in node) {
    for (const child of node.children) collectDefinitions(child, found);
  }

  return found;
};

/** Point references at their targets, leaving plain links and images. */
const resolveReferences = <Node extends Nodes>(
  node: Node,
  definitions: ReadonlyMap<string, Definition>,
): Node | Nodes => {
  if (node.type === 'linkReference' || node.type === 'imageReference') {
    const target = definitions.get(node.identifier);
    if (!target) return node;

    const { url, title } = target;
    if (node.type === 'imageReference') {
      return { type: 'image', url, title, alt: node.alt };
    }

    return resolveReferences(
      { type: 'link', url, title, children: node.children },
      definitions,
    );
  }

  if (!('children' in node)) return node;

  // Swapping a reference for what it resolves to is valid anywhere the
  // reference was, which the types can't express.
  return {
    ...node,
    children: node.children.map((child) =>
      resolveReferences(child, definitions),
    ),
  };
};

/** Interpret the HTML throughout a tree. */
const interpretHtml = (node: RootContent): RootContent => {
  if (!('children' in node)) return node;
  const children = node.children.map(interpretHtml);

  switch (node.type) {
    // Made of parts that can't be HTML.
    case 'list':
    case 'table':
    case 'tableRow':
      return { ...node, children } as RootContent;
    case 'blockquote':
    case 'listItem':
      return {
        ...node,
        children: groupByTags(children).flatMap(interpretBlocks),
      } as RootContent;
    default:
      return { ...node, children: interpretInline(children) } as RootContent;
  }
};

/**
 * Parse a document. Pass the last result to get the same object back for
 * every block that hasn't changed, so only edited blocks render again.
 */
export const parseBlocks = (
  text: string,
  previous: readonly Block[] = [],
): Block[] => {
  // The parser skips a byte order mark without counting it in offsets.
  const source = text.replace(/^\uFEFF/, '');
  const root = fromMarkdown(source, GITHUB_FLAVORED);
  const definitions = collectDefinitions(root);

  // A definition can change how any block reads, even far away.
  const shared = JSON.stringify(
    Array.from(definitions.values(), ({ identifier, url, title }) => [
      identifier,
      url,
      title,
    ]),
  );

  const reusable = new Map<string, Block[]>();
  for (const block of previous) {
    const matches = reusable.get(block.fingerprint);
    if (matches) matches.push(block);
    else reusable.set(block.fingerprint, [block]);
  }

  return groupByTags(root.children).map((group) => {
    // Indentation is outside the block, but decides how much to strip from
    // the lines within it.
    const { start } = group[0].position!;
    const { end } = group.at(-1)!.position!;
    const own = source.slice(start.offset, end.offset);
    const fingerprint = `${start.column}:${shared}:${own}`;

    return (
      reusable.get(fingerprint)?.shift() ?? {
        nodes: interpretBlocks(
          group.map((node) =>
            interpretHtml(resolveReferences(node, definitions) as RootContent),
          ),
        ),
        fingerprint,
      }
    );
  });
};
