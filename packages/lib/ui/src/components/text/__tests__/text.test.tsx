import { render, screen } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import Text from '../text';

describe('Text', () => {
  it('renders the tag written as a literal', () => {
    render(() => (
      <Text as="p" selectable testId="text">
        Content
      </Text>
    ));

    const element = screen.getByTestId('text');
    expect(element.tagName).toBe('P');
    expect(element).toHaveTextContent('Content');
  });

  it('follows a tag written as an expression', async () => {
    const [tag, setTag] = createSignal<'span' | 'strong'>('span');
    render(() => <Text as={tag()} selectable testId="text" />);

    expect(screen.getByTestId('text').tagName).toBe('SPAN');

    setTag('strong');
    await vi.waitFor(() => {
      expect(screen.getByTestId('text').tagName).toBe('STRONG');
    });
  });

  it('keeps its own props off the element', () => {
    render(() => (
      <Text as="p" size={3} weight="bold" m={2} selectable testId="text" />
    ));

    expect(screen.getByTestId('text').getAttributeNames().sort()).toEqual([
      'class',
      'data-testid',
    ]);
  });

  it('passes everything else through, with the given class last', () => {
    render(() => (
      <Text as="p" selectable testId="text" class="mine" aria-label="Label" />
    ));

    const element = screen.getByTestId('text');
    expect(element).toHaveAttribute('aria-label', 'Label');
    expect(element.className.split(' ').at(-1)).toBe('mine');
  });
});
