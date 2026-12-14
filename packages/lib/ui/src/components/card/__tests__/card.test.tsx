import { render, screen } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import Card from '../card';

describe('Card', () => {
  it('renders the tag written as a literal', () => {
    render(() => (
      <Card as="div" testId="card">
        Content
      </Card>
    ));

    const element = screen.getByTestId('card');
    expect(element.tagName).toBe('DIV');
    expect(element).toHaveTextContent('Content');
  });

  it('follows a tag written as an expression', async () => {
    const [tag, setTag] = createSignal<'section' | 'article'>('section');
    render(() => <Card as={tag()} testId="card" />);

    expect(screen.getByTestId('card').tagName).toBe('SECTION');

    setTag('article');
    await vi.waitFor(() => {
      expect(screen.getByTestId('card').tagName).toBe('ARTICLE');
    });
  });

  it('keeps its own props off the element', () => {
    render(() => (
      <Card as="div" size={2} variant="surface" m={2} testId="card" />
    ));

    expect(screen.getByTestId('card').getAttributeNames().sort()).toEqual([
      'class',
      'data-testid',
    ]);
  });

  it('passes everything else through, with the given class last', () => {
    render(() => (
      <Card as="div" testId="card" class="mine" aria-label="Label" />
    ));

    const element = screen.getByTestId('card');
    expect(element).toHaveAttribute('aria-label', 'Label');
    expect(element.className.split(' ').at(-1)).toBe('mine');
  });
});
