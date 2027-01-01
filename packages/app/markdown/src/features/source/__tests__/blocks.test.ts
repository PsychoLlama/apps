import { parseBlocks } from '../blocks';

describe('parseBlocks', () => {
  it('resolves references wherever they and their definitions are', () => {
    const [list] = parseBlocks(
      '- [*a*][x] ![b][Y]\n\n> [x]: https://x.dev "X"\n\n[y]: https://y.dev',
    );

    expect(list?.nodes[0]).toMatchObject({
      children: [
        {
          children: [
            {
              children: [
                {
                  type: 'link',
                  url: 'https://x.dev',
                  title: 'X',
                  children: [{ type: 'emphasis' }],
                },
                { type: 'text' },
                { type: 'image', url: 'https://y.dev', alt: 'b' },
              ],
            },
          ],
        },
      ],
    });
  });

  it('keeps the blocks an edit leaves alone', () => {
    const before = parseBlocks('# Title\n\none\n\ntwo');
    const after = parseBlocks('# Title\n\nnew\n\none!\n\ntwo', before);

    expect(after[0]).toBe(before[0]);
    expect(after[3]).toBe(before[2]);
    expect(before).not.toContain(after[1]);
    expect(before).not.toContain(after[2]);
  });

  it('never hands out the same block twice', () => {
    const before = parseBlocks('same');
    const [first, second] = parseBlocks('same\n\nsame', before);

    expect(first).toBe(before[0]);
    expect(second).not.toBe(first);
  });

  it('updates a block when only its definition changes', () => {
    const before = parseBlocks('[a]\n\n[a]: https://old.dev');
    const [link] = parseBlocks('[a]\n\n[a]: https://new.dev', before);

    expect(link?.nodes[0]).toMatchObject({
      children: [{ type: 'link', url: 'https://new.dev' }],
    });
  });

  it('sees an edit at the end of a file with a byte order mark', () => {
    const before = parseBlocks('\uFEFFabc');
    const [block] = parseBlocks('\uFEFFabd', before);

    expect(block?.nodes[0]).toMatchObject({ children: [{ value: 'abd' }] });
  });
});
