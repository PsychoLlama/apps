import { render, screen } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import Container from '../container';

describe('Container', () => {
  it('renders the tag written as a literal', () => {
    render(() => (
      <Container as="div" testId="container">
        Content
      </Container>
    ));

    const element = screen.getByTestId('container');
    expect(element.tagName).toBe('DIV');
    expect(element).toHaveTextContent('Content');
  });

  it('follows a tag written as an expression', async () => {
    const [tag, setTag] = createSignal<'main' | 'section'>('main');
    render(() => <Container as={tag()} testId="container" />);

    expect(screen.getByTestId('container').tagName).toBe('MAIN');

    setTag('section');
    await vi.waitFor(() => {
      expect(screen.getByTestId('container').tagName).toBe('SECTION');
    });
  });

  it('keeps its own props off the element', () => {
    render(() => (
      <Container as="div" size={2} align="start" testId="container" />
    ));

    expect(screen.getByTestId('container').getAttributeNames().sort()).toEqual([
      'class',
      'data-testid',
    ]);
  });

  it('passes everything else through, with the given class last', () => {
    render(() => (
      <Container as="div" testId="container" class="mine" aria-label="Label" />
    ));

    const element = screen.getByTestId('container');
    expect(element).toHaveAttribute('aria-label', 'Label');
    expect(element.className.split(' ').at(-1)).toBe('mine');
  });
});
