import { render, screen } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import Grid from '../grid';

describe('Grid', () => {
  it('renders the tag written as a literal', () => {
    render(() => (
      <Grid as="div" testId="grid">
        Content
      </Grid>
    ));

    const element = screen.getByTestId('grid');
    expect(element.tagName).toBe('DIV');
    expect(element).toHaveTextContent('Content');
  });

  it('follows a tag written as an expression', async () => {
    const [tag, setTag] = createSignal<'section' | 'ul'>('section');
    render(() => <Grid as={tag()} testId="grid" />);

    expect(screen.getByTestId('grid').tagName).toBe('SECTION');

    setTag('ul');
    await vi.waitFor(() => {
      expect(screen.getByTestId('grid').tagName).toBe('UL');
    });
  });

  it('keeps its own props off the element', () => {
    render(() => <Grid as="div" m={2} testId="grid" />);

    expect(screen.getByTestId('grid').getAttributeNames().sort()).toEqual([
      'class',
      'data-testid',
    ]);
  });

  it('passes everything else through, with the given class last', () => {
    render(() => (
      <Grid as="div" testId="grid" class="mine" aria-label="Label" />
    ));

    const element = screen.getByTestId('grid');
    expect(element).toHaveAttribute('aria-label', 'Label');
    expect(element.className.split(' ').at(-1)).toBe('mine');
  });
});
