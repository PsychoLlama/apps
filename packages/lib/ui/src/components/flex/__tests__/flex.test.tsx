import { render, screen } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import Flex from '../flex';

describe('Flex', () => {
  it('renders the tag written as a literal', () => {
    render(() => (
      <Flex as="div" testId="flex">
        Content
      </Flex>
    ));

    const element = screen.getByTestId('flex');
    expect(element.tagName).toBe('DIV');
    expect(element).toHaveTextContent('Content');
  });

  it('follows a tag written as an expression', async () => {
    const [tag, setTag] = createSignal<'section' | 'ul'>('section');
    render(() => <Flex as={tag()} testId="flex" />);

    expect(screen.getByTestId('flex').tagName).toBe('SECTION');

    setTag('ul');
    await vi.waitFor(() => {
      expect(screen.getByTestId('flex').tagName).toBe('UL');
    });
  });

  it('keeps its own props off the element', () => {
    render(() => <Flex as="div" m={2} testId="flex" />);

    expect(screen.getByTestId('flex').getAttributeNames().sort()).toEqual([
      'class',
      'data-testid',
    ]);
  });

  it('passes everything else through, with the given class last', () => {
    render(() => (
      <Flex as="div" testId="flex" class="mine" aria-label="Label" />
    ));

    const element = screen.getByTestId('flex');
    expect(element).toHaveAttribute('aria-label', 'Label');
    expect(element.className.split(' ').at(-1)).toBe('mine');
  });
});
