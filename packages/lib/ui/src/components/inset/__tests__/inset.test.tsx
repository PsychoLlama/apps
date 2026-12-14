import { render, screen } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import Inset from '../inset';

describe('Inset', () => {
  it('renders the tag written as a literal', () => {
    render(() => (
      <Inset as="div" testId="inset">
        Content
      </Inset>
    ));

    const element = screen.getByTestId('inset');
    expect(element.tagName).toBe('DIV');
    expect(element).toHaveTextContent('Content');
  });

  it('follows a tag written as an expression', async () => {
    const [tag, setTag] = createSignal<'section' | 'figure'>('section');
    render(() => <Inset as={tag()} testId="inset" />);

    expect(screen.getByTestId('inset').tagName).toBe('SECTION');

    setTag('figure');
    await vi.waitFor(() => {
      expect(screen.getByTestId('inset').tagName).toBe('FIGURE');
    });
  });

  it('keeps its own props off the element', () => {
    render(() => <Inset as="div" side="top" testId="inset" />);

    expect(screen.getByTestId('inset').getAttributeNames().sort()).toEqual([
      'class',
      'data-testid',
    ]);
  });

  it('passes everything else through, with the given class last', () => {
    render(() => (
      <Inset as="div" testId="inset" class="mine" aria-label="Label" />
    ));

    const element = screen.getByTestId('inset');
    expect(element).toHaveAttribute('aria-label', 'Label');
    expect(element.className.split(' ').at(-1)).toBe('mine');
  });
});
