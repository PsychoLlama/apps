import type { Nodes } from 'mdast';
import { parseBlocks } from '../blocks';

/** A document's tree as nested types and text, for reading at a glance. */
const outline = (markdown: string) => {
  const describeNode = (node: Nodes): string => {
    if (node.type === 'details') {
      const summary = node.summary.map(describeNode).join(' ');
      const children = node.children.map(describeNode).join(' ');
      return `details(${summary} | ${children})`;
    }

    if ('children' in node) {
      return `${node.type}(${node.children.map(describeNode).join(' ')})`;
    }

    return 'value' in node ? JSON.stringify(node.value) : node.type;
  };

  return parseBlocks(markdown).map((block) =>
    block.nodes.map(describeNode).join(' '),
  );
};

describe('HTML', () => {
  it('reads a README header', () => {
    const [block] = parseBlocks(
      '<p align="center">\n  <a href="https://a.dev?b=1&amp;c=2"><img src="https://a.dev/logo.png" width="200px" alt="Logo"></a>\n</p>',
    );

    expect(block?.nodes).toMatchObject([
      {
        type: 'aligned',
        align: 'center',
        children: [
          {
            type: 'paragraph',
            children: [
              { type: 'text' },
              {
                type: 'link',
                url: 'https://a.dev?b=1&c=2',
                children: [
                  {
                    type: 'image',
                    url: 'https://a.dev/logo.png',
                    alt: 'Logo',
                    data: { width: '200' },
                  },
                ],
              },
              { type: 'text' },
            ],
          },
        ],
      },
    ]);
  });

  it('pairs tags with Markdown between them', () => {
    expect(
      outline(
        'before\n\n<details>\n<summary><b>More</b></summary>\n\n- *one*\n\n</details>\n\nafter',
      ),
    ).toEqual([
      'paragraph("before")',
      'details(strong("More") | list(listItem(paragraph(emphasis("one")))))',
      'paragraph("after")',
    ]);
  });

  it('pairs tags within a line', () => {
    expect(outline('Press <kbd>Ctrl *C*</kbd><br>now')).toEqual([
      'paragraph("Press " kbd("Ctrl " emphasis("C")) break "now")',
    ]);
  });

  it('pairs tags inside quotes and lists', () => {
    expect(outline('> <div align="right">\n>\n> text\n>\n> </div>')).toEqual([
      'blockquote(aligned(paragraph("text")))',
    ]);
  });

  it('does not let an open tag swallow what follows', () => {
    expect(outline('<details>\n\none\n\ntwo')).toEqual([
      'details( | )',
      'paragraph("one")',
      'paragraph("two")',
    ]);
  });

  it('drops comments', () => {
    expect(outline('<!-- hidden -->\n\na <!-- b --> c')).toEqual([
      '',
      'paragraph("a " " c")',
    ]);
  });

  it.each([
    '<script>alert(1)</script>',
    '<iframe src="https://a.dev"></iframe>',
    '<style>* { display: none }</style>',
    '<table><tr><td>x</td></tr></table>',
    '</details>',
  ])('leaves %s as source', (html) => {
    expect(outline(html)).toEqual([JSON.stringify(html)]);
  });

  it('keeps Markdown that the HTML around it would lose', () => {
    const [block] = outline('<title>\n\n**kept**\n\n</title>');
    expect(block).toContain('strong("kept")');
  });

  it('cannot be tricked into repeating Markdown', () => {
    const slot = '<markdown-slot n="0"></markdown-slot>';
    expect(outline(`once ${slot}`)).toEqual([
      'paragraph("once " "<markdown-slot n=\\"0\\">" "</markdown-slot>")',
    ]);
  });
});
