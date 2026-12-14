import { render, screen } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import Heading from '../heading';

describe('Heading', () => {
  it('renders the tag written as a literal', () => {
    render(() => (
      <Heading as="h1" selectable testId="heading">
        Content
      </Heading>
    ));

    const element = screen.getByTestId('heading');
    expect(element.tagName).toBe('H1');
    expect(element).toHaveTextContent('Content');
  });

  it('follows a tag written as an expression', async () => {
    const [tag, setTag] = createSignal<'h2' | 'h3'>('h2');
    render(() => <Heading as={tag()} selectable testId="heading" />);

    expect(screen.getByTestId('heading').tagName).toBe('H2');

    setTag('h3');
    await vi.waitFor(() => {
      expect(screen.getByTestId('heading').tagName).toBe('H3');
    });
  });

  it('keeps its own props off the element', () => {
    render(() => (
      <Heading as="h1" size={3} m={2} selectable testId="heading" />
    ));

    expect(screen.getByTestId('heading').getAttributeNames().sort()).toEqual([
      'class',
      'data-testid',
    ]);
  });

  it('passes everything else through, with the given class last', () => {
    render(() => (
      <Heading
        as="h1"
        selectable
        testId="heading"
        class="mine"
        aria-label="Label"
      />
    ));

    const element = screen.getByTestId('heading');
    expect(element).toHaveAttribute('aria-label', 'Label');
    expect(element.className.split(' ').at(-1)).toBe('mine');
  });
});
