import { For } from 'solid-js';
import { render, screen, within } from '@solidjs/testing-library';
import { parseBlocks } from '../../source/blocks';
import { renderBlock } from '../block';

// What jsdom is missing for a table's scroll area.
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

const show = (markdown: string) =>
  render(() => (
    <For each={parseBlocks(markdown)}>
      {(block) => <For each={block.nodes}>{renderBlock}</For>}
    </For>
  )).container;

describe('renderBlock', () => {
  it('renders each heading at its own level', () => {
    show('# One\n\nTwo\n---\n\n###### Six');

    for (const [name, level] of [
      ['One', 1],
      ['Two', 2],
      ['Six', 6],
    ] as const) {
      expect(screen.getByRole('heading', { name, level })).toBeVisible();
    }
  });

  it('numbers an ordered list from where the source does', () => {
    show('3. three\n4. four\n   - nested');

    const [outer, nested] = screen.getAllByRole('list');
    expect(outer).toHaveAttribute('start', '3');
    expect(within(nested).getByRole('listitem')).toHaveTextContent('nested');
  });

  it('keeps the whitespace in code', () => {
    const container = show('```ts\nif (a) {\n  b();\n}\n```');

    expect(container.querySelector('pre')?.textContent).toBe(
      'if (a) {\n  b();\n}',
    );
  });

  it('opens links in a new tab', () => {
    show('[**site**](https://a.dev "Title")');

    const link = screen.getByRole('link', { name: 'site' });
    expect(link).toHaveAttribute('href', 'https://a.dev/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('title', 'Title');
  });

  it('leaves the text of a link it cannot follow', () => {
    const container = show('[run](javascript:alert(1)) [guide](./guide.md)');

    expect(screen.queryByRole('link')).toBeNull();
    expect(container).toHaveTextContent('run guide');
  });

  it('renders a linked badge', () => {
    show('[![CI](https://a.dev/ci.svg)](https://a.dev)');

    const link = screen.getByRole('link', { name: 'CI' });
    expect(within(link).getByRole('img')).toHaveAttribute(
      'src',
      'https://a.dev/ci.svg',
    );
  });

  it('shows the description of an image it cannot load', () => {
    const container = show('![A diagram](./diagram.png)');

    expect(screen.queryByRole('img')).toBeNull();
    expect(container).toHaveTextContent('A diagram');
  });

  it('takes nothing from HTML but what it allows', () => {
    const container = show(
      '<img src="https://a.dev/b.png" onerror="alert(1)" style="position: fixed">\n\n<a href="javascript:alert(1)" onclick="alert(1)">link</a>\n\n<script>alert(1)</script>',
    );

    const image = container.querySelector('img');
    expect(image).toHaveAttribute('src', 'https://a.dev/b.png');
    expect(image).not.toHaveAttribute('onerror');
    expect(image).not.toHaveAttribute('style');
    expect(container.querySelector('a, script')).toBeNull();
    expect(container).toHaveTextContent('<script>alert(1)</script>');
  });

  it('keeps a section open when it renders again', () => {
    const source = '<details><summary>More</summary>text</details>';
    const first = show(source).querySelector('details');
    expect(first).not.toHaveAttribute('open');

    within(first!).getByText('More').click();
    expect(show(source).querySelector('details')).toHaveAttribute('open');
  });

  it('renders a table with as many columns as its header', () => {
    show('| A | **B** |\n| - | - |\n| 1 |\n| 1 | `2` | 3 |');

    expect(
      screen.getAllByRole('columnheader').map((cell) => cell.textContent),
    ).toEqual(['A', 'B']);
    expect(screen.getAllByRole('cell').map((cell) => cell.textContent)).toEqual(
      ['1', '', '1', '2'],
    );
  });

  it('shows which tasks are done', () => {
    show('- [x] done\n- [ ] not done\n- neither');

    const [done, open, plain] = screen.getAllByRole('listitem');
    expect(within(done).getByRole('checkbox')).toBeChecked();
    expect(within(open).getByRole('checkbox')).not.toBeChecked();
    expect(within(plain).queryByRole('checkbox')).toBeNull();
  });

  it('strikes out deleted text and links bare URLs', () => {
    const container = show('~~gone~~ https://a.dev/b');

    expect(container.querySelector('del')).toHaveTextContent('gone');
    expect(
      screen.getByRole('link', { name: 'https://a.dev/b' }),
    ).toHaveAttribute('href', 'https://a.dev/b');
  });
});
