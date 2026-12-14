import { render, screen } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import { dynamic, isStatic, omit } from '@lib/solid-compat';

type Tag = 'p' | 'span' | 'h2';

/** A polymorphic component the way `@lib/ui` writes one. */
const Polymorphic = (props: { as: Tag; label: string; class?: string }) => {
  const Element = dynamic(() => props.as, { static: isStatic(props, 'as') });

  return <Element data-testid="element" {...omit(props, 'as', 'label')} />;
};

// Solid 2 applies a write on its next flush, where Solid 1 applies it at
// once. Retrying the assertion covers both.
const settled = (assertion: () => void) => vi.waitFor(assertion);

describe('dynamic', () => {
  it('renders a tag written as a literal', () => {
    render(() => <Polymorphic as="p" label="one" class="note" />);

    const element = screen.getByTestId('element');
    expect(element.tagName).toBe('P');
    expect(element.className).toBe('note');
  });

  it('follows a tag written as an expression', async () => {
    const [tag, setTag] = createSignal<Tag>('span');
    render(() => <Polymorphic as={tag()} label="one" />);

    expect(screen.getByTestId('element').tagName).toBe('SPAN');

    setTag('h2');
    await settled(() => {
      expect(screen.getByTestId('element').tagName).toBe('H2');
    });
  });

  it('keeps other props reactive when the tag is a literal', async () => {
    const [name, setName] = createSignal('one');
    render(() => <Polymorphic as="p" label="one" class={name()} />);

    expect(screen.getByTestId('element').className).toBe('one');

    setName('two');
    await settled(() => {
      expect(screen.getByTestId('element').className).toBe('two');
    });
  });

  it('renders a source declared static', () => {
    const Item = dynamic(() => 'li' as const, { static: true });
    render(() => <Item data-testid="item" />);

    expect(screen.getByTestId('item').tagName).toBe('LI');
  });
});
