/**
 * Turns the HTML in a document into syntax tree nodes, for a short list of
 * tags. The rest stays as source for the reader to see.
 *
 * The browser parses the HTML into an inert document, which runs no scripts
 * and loads nothing. Only the tags and attributes named here are read back
 * out of it, so no markup from the document ever reaches the page.
 *
 * @module
 */

import type {
  BlockContent,
  DefinitionContent,
  PhrasingContent,
  Parent,
  RootContent,
} from 'mdast';

/** Which side content lines up on. */
export type Alignment = 'left' | 'center' | 'right';

/** Content with an `align` attribute around it. */
export interface Aligned extends Parent {
  type: 'aligned';
  align: Alignment;
  children: (BlockContent | DefinitionContent)[];
}

/** A section the reader can open and close. */
export interface Details extends Parent {
  type: 'details';
  open: boolean;
  summary: PhrasingContent[];
  children: (BlockContent | DefinitionContent)[];
}

/** A key to press. */
export interface KeyboardInput extends Parent {
  type: 'kbd';
  children: PhrasingContent[];
}

declare module 'mdast' {
  interface BlockContentMap {
    aligned: Aligned;
    details: Details;
  }

  interface PhrasingContentMap {
    kbd: KeyboardInput;
  }

  interface RootContentMap {
    aligned: Aligned;
    details: Details;
    kbd: KeyboardInput;
  }

  interface HeadingData {
    align?: Alignment;
  }

  interface ImageData {
    /** As written: pixels, or a percentage. */
    width?: string;

    /** As written: pixels, or a percentage. */
    height?: string;
  }
}

/** Stands in for Markdown between tags while the HTML is parsed. */
const SLOT = 'markdown-slot';

const INLINE_TAGS = new Set([
  'a',
  'b',
  'br',
  'del',
  'em',
  'i',
  'img',
  'kbd',
  's',
  'strong',
]);

const HEADING_DEPTH = { h1: 1, h2: 2, h3: 3, h4: 4, h5: 5, h6: 6 } as const;

const isHeadingTag = (tag: string): tag is keyof typeof HEADING_DEPTH =>
  Object.hasOwn(HEADING_DEPTH, tag);

const isElement = (node: Node): node is Element =>
  node.nodeType === Node.ELEMENT_NODE;

const parse = (html: string): HTMLElement =>
  new DOMParser().parseFromString(`<!doctype html><body>${html}`, 'text/html')
    .body;

/** Join nodes into one piece of HTML, with slots for the Markdown. */
const toMarkup = (nodes: readonly RootContent[]): string =>
  nodes
    .map((node, index) =>
      node.type === 'html' ? node.value : `<${SLOT} n="${index}"></${SLOT}>`,
    )
    .join('');

const readAlignment = (element: Element): Alignment | undefined => {
  const align = element.getAttribute('align')?.toLowerCase();
  return align === 'left' || align === 'center' || align === 'right'
    ? align
    : undefined;
};

const readLength = (element: Element, name: string): string | undefined =>
  /^\s*(\d+%?)(?:px)?\s*$/i.exec(element.getAttribute(name) ?? '')?.[1];

/** An element's own tags as source, without what's inside it. */
const tagSource = (element: Element): [open: string, close: string] => {
  const shell = (element.cloneNode(false) as Element).outerHTML;
  const close = `</${element.localName}>`;
  return shell.endsWith(close)
    ? [shell.slice(0, -close.length), close]
    : [shell, ''];
};

/** Reads nodes back out of parsed HTML, filling slots as it goes. */
class Interpreter {
  /** Slots filled so far. They're only right if filled in order. */
  #filled = 0;
  #inOrder = true;
  readonly #nodes: readonly RootContent[];
  readonly #slots: readonly number[];

  constructor(nodes: readonly RootContent[]) {
    this.#nodes = nodes;
    this.#slots = nodes.flatMap((node, index) =>
      node.type === 'html' ? [] : [index],
    );
  }

  /** Whether every slot was filled, once each and in order. */
  get complete(): boolean {
    return this.#inOrder && this.#filled === this.#slots.length;
  }

  #peek(slot: Element): RootContent | undefined {
    return this.#nodes[Number(slot.getAttribute('n'))];
  }

  #fill(slot: Element): RootContent[] {
    if (slot.getAttribute('n') !== String(this.#slots[this.#filled])) {
      this.#inOrder = false;
      return [];
    }

    this.#filled++;
    const node = this.#peek(slot);
    return node ? [node] : [];
  }

  /** Read content that sits within a line. */
  phrasing(parent: Node): PhrasingContent[] {
    return Array.from(parent.childNodes).flatMap((child) =>
      this.#phrase(child),
    );
  }

  #phrase(node: Node): PhrasingContent[] {
    if (node.nodeType === Node.TEXT_NODE) {
      return [{ type: 'text', value: node.nodeValue ?? '' }];
    }

    if (!isElement(node)) return [];

    switch (node.localName) {
      case SLOT:
        return this.#fill(node).flatMap((filled) =>
          filled.type === 'paragraph' || filled.type === 'heading'
            ? filled.children
            : // `#holdsBlocks` keeps other blocks away from here.
              [filled as PhrasingContent],
        );
      case 'a':
        return [
          {
            type: 'link',
            url: node.getAttribute('href') ?? '',
            title: node.getAttribute('title'),
            children: this.phrasing(node),
          },
        ];
      case 'b':
      case 'strong':
        return [{ type: 'strong', children: this.phrasing(node) }];
      case 'i':
      case 'em':
        return [{ type: 'emphasis', children: this.phrasing(node) }];
      case 's':
      case 'del':
        return [{ type: 'delete', children: this.phrasing(node) }];
      case 'kbd':
        return [{ type: 'kbd', children: this.phrasing(node) }];
      case 'br':
        return [{ type: 'break' }];
      case 'img':
        return [
          {
            type: 'image',
            url: node.getAttribute('src') ?? '',
            alt: node.getAttribute('alt'),
            title: node.getAttribute('title'),
            data: {
              width: readLength(node, 'width'),
              height: readLength(node, 'height'),
            },
          },
        ];
      default: {
        const [open, close] = tagSource(node);
        return [
          { type: 'html', value: open },
          ...this.phrasing(node),
          { type: 'html', value: close },
        ];
      }
    }
  }

  /** Whether an element has Markdown in it that can't sit within a line. */
  #holdsBlocks(element: Element): boolean {
    return Array.from(element.querySelectorAll(SLOT)).some((slot) => {
      const type = this.#peek(slot)?.type;
      return type !== 'paragraph' && type !== 'heading';
    });
  }

  /** Read content that stands on its own. */
  flow(nodes: Iterable<Node>): BlockContent[] {
    const blocks: BlockContent[] = [];
    let line: PhrasingContent[] = [];

    const endLine = () => {
      const blank = line.every(
        (node) => node.type === 'text' && !node.value.trim(),
      );
      if (!blank) blocks.push({ type: 'paragraph', children: line });
      line = [];
    };

    for (const node of nodes) {
      const inline = isElement(node)
        ? INLINE_TAGS.has(node.localName) && !this.#holdsBlocks(node)
        : true;

      if (inline) {
        line.push(...this.#phrase(node));
      } else {
        endLine();
        blocks.push(...this.#block(node as Element));
      }
    }

    endLine();
    return blocks;
  }

  #block(element: Element): BlockContent[] {
    const tag = element.localName;
    if (tag === SLOT) return this.#fill(element) as BlockContent[];

    // Inline, but with blocks inside. The blocks matter more.
    if (INLINE_TAGS.has(tag)) return this.flow(element.childNodes);

    if (isHeadingTag(tag) && !this.#holdsBlocks(element)) {
      return [
        {
          type: 'heading',
          depth: HEADING_DEPTH[tag],
          data: { align: readAlignment(element) },
          children: this.phrasing(element),
        },
      ];
    }

    if (tag === 'p' || tag === 'div' || isHeadingTag(tag)) {
      const align = readAlignment(element);
      const children = this.flow(element.childNodes);
      return align ? [{ type: 'aligned', align, children }] : children;
    }

    if (tag === 'hr') return [{ type: 'thematicBreak' }];

    if (tag === 'details') {
      const contents = Array.from(element.childNodes);
      const summary = contents.find(
        (child) => isElement(child) && child.localName === 'summary',
      );

      return [
        {
          type: 'details',
          open: element.hasAttribute('open'),
          summary: summary ? this.phrasing(summary) : [],
          children: this.flow(contents.filter((child) => child !== summary)),
        },
      ];
    }

    if (!element.querySelector(SLOT)) {
      return [{ type: 'html', value: element.outerHTML }];
    }

    const [open, close] = tagSource(element);
    return [
      { type: 'html', value: open },
      ...this.flow(element.childNodes),
      { type: 'html', value: close },
    ];
  }
}

/**
 * Interpret sibling nodes together. Returns them as they were if the HTML
 * can't be read without losing or reordering the Markdown in it.
 */
const interpret = <Content extends RootContent>(
  nodes: Content[],
  read: (interpreter: Interpreter, body: HTMLElement) => RootContent[],
): Content[] => {
  if (!nodes.some((node) => node.type === 'html')) return nodes;

  const body = parse(toMarkup(nodes));
  const interpreter = new Interpreter(nodes);
  const result = read(interpreter, body);

  // Nothing in it was understood, apart from comments. What was written
  // reads better than what the parser made of it.
  const onlyComments =
    body.hasChildNodes() &&
    Array.from(body.childNodes).every(
      (child) =>
        child.nodeType === Node.COMMENT_NODE || !child.nodeValue?.trim(),
    ) &&
    body.childElementCount === 0;
  const understood =
    onlyComments || result.some((node) => node.type !== 'html');

  // What comes back is valid where the HTML was.
  return interpreter.complete && understood ? (result as Content[]) : nodes;
};

/** Interpret the HTML among content within a line. */
export const interpretInline = <Content extends RootContent>(
  nodes: Content[],
): Content[] =>
  interpret(nodes, (interpreter, body) => interpreter.phrasing(body));

/** Interpret the HTML among content that stands on its own. */
export const interpretBlocks = <Content extends RootContent>(
  nodes: Content[],
): Content[] =>
  interpret(nodes, (interpreter, body) => interpreter.flow(body.childNodes));

/** The HTML nodes, from `start` on, that leave no tag open after them. */
const findBoundaries = (
  nodes: readonly RootContent[],
  start: number,
): number[] => {
  const markup = nodes
    .slice(start)
    .map((node, offset) =>
      node.type === 'html'
        ? `${node.value}<${SLOT} end="${start + offset}"></${SLOT}>`
        : '',
    )
    .join('');

  // A marker lands at the top level only if everything before it closed.
  return Array.from(parse(markup).children).flatMap((element) =>
    element.localName === SLOT ? [Number(element.getAttribute('end'))] : [],
  );
};

/**
 * Split blocks into the smallest groups that can be interpreted alone. A
 * tag and the one that closes it can be blocks apart, with Markdown between.
 */
export const groupByTags = <Content extends RootContent>(
  nodes: readonly Content[],
): Content[][] => {
  const groups: Content[][] = [];
  let boundaries: number[] | undefined;

  for (let start = 0; start < nodes.length;) {
    let end = start;

    if (nodes[start]?.type === 'html') {
      boundaries ??= findBoundaries(nodes, start);
      const closing = boundaries.find((index) => index >= start);

      // A tag that's never closed stands alone, so it can't swallow the
      // rest of the document while it's being typed. What follows has to be
      // read again without it.
      if (closing === undefined) boundaries = undefined;
      else end = closing;
    }

    groups.push(nodes.slice(start, end + 1));
    start = end + 1;
  }

  return groups;
};
