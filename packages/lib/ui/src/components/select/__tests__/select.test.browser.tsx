/**
 * Behavior tests for Select: where the list lands, what opens and closes
 * it, and what choosing does. A real browser, since all of it turns on
 * layout and real pointers.
 */

import { createSignal } from 'solid-js';
import { render, screen, waitFor } from '@solidjs/testing-library';
import { page, userEvent } from 'vitest/browser';
import Button from '../../button/button';
import Select, {
  type SelectEntry,
  type SelectOption,
  type SelectProps,
} from '../select';
import * as fixture from './select.test.browser.css';

const FRUIT: ReadonlyArray<SelectOption> = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'grape', label: 'Grape', disabled: true },
  { value: 'orange', label: 'Orange' },
];

const NUMBERS: ReadonlyArray<SelectOption> = Array.from(
  { length: 60 },
  (_item, index) => ({ value: String(index), label: `Number ${index}` }),
);

const PRODUCE: ReadonlyArray<SelectEntry> = [
  { value: 'any', label: 'Any' },
  { label: 'Fruit', options: FRUIT },
  { options: [{ value: 'leek', label: 'Leek' }] },
];

/** Options for {@link setup}. */
interface SetupOptions {
  options?: ReadonlyArray<SelectEntry>;
  value?: string;
  disabled?: boolean;
  skeleton?: boolean;
  class?: string;
  size?: SelectProps['size'];
  variant?: SelectProps['variant'];
}

/** A labelled select, with a button outside it. */
const setup = ({
  options = FRUIT,
  value: initial,
  class: className = fixture.stage,
  ...rest
}: SetupOptions = {}) => {
  const onValueChange = vi.fn<(value: string) => void>();
  const [value, setValue] = createSignal(initial);

  render(() => (
    <>
      <div class={className}>
        <label for="fruit">Fruit</label>
        <Select
          {...rest}
          id="fruit"
          testId="select"
          placeholder="Choose one"
          options={options}
          value={value()}
          onValueChange={(next) => {
            onValueChange(next);
            setValue(next);
          }}
        />
      </div>
      <Button as="button" testId="outside" class={fixture.outside}>
        Outside
      </Button>
    </>
  ));

  return {
    trigger: screen.getByTestId('select'),
    outside: screen.getByTestId('outside'),
    list: () => screen.queryByTestId('select-list'),
    option: (value: string) => screen.getByTestId(`select-list-${value}`),
    onValueChange,
  };
};

/** Click the trigger and wait for an option to take focus. */
const openOnto = async (trigger: HTMLElement, value: string) => {
  await userEvent.click(trigger);
  await waitFor(() =>
    expect(screen.getByTestId(`select-list-${value}`)).toHaveFocus(),
  );
};

/** Box of the text inside an element, rather than of the element. */
const textBox = (element: HTMLElement, text: string) => {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    if (walker.currentNode.textContent !== text) continue;
    const range = document.createRange();
    range.selectNodeContents(walker.currentNode);
    return range.getBoundingClientRect();
  }
  throw new Error(`No text "${text}"`);
};

/** A mouse event at the middle of an element. */
const mouse = (type: string, element: Element) => {
  const box = element.getBoundingClientRect();
  element.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerType: 'mouse',
      button: 0,
      clientX: box.left + box.width / 2,
      clientY: box.top + box.height / 2,
    }),
  );
};

describe('Select', () => {
  // --- Accessibility ---

  it('starts closed, showing the chosen label', () => {
    const { trigger, list } = setup({ value: 'banana' });

    expect(list()).toBeNull();
    expect(trigger).toHaveTextContent('Banana');
    expect(trigger).toHaveAttribute('role', 'combobox');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).not.toHaveAttribute('aria-controls');
  });

  it('shows the placeholder when nothing is chosen', () => {
    expect(setup().trigger).toHaveTextContent('Choose one');
  });

  it('opens a list named after the control', async () => {
    const { trigger, list, option } = setup({ value: 'banana' });

    await openOnto(trigger, 'banana');

    expect(screen.getByRole('listbox', { name: 'Fruit' })).toBe(list());
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls', list()?.id);
    expect(option('banana')).toHaveAttribute('aria-selected', 'true');
    expect(option('apple')).toHaveAttribute('aria-selected', 'false');
    expect(option('grape')).toHaveAttribute('aria-disabled', 'true');
  });

  // --- Position ---

  it.each([
    { size: 1, variant: 'surface' },
    { size: 2, variant: 'soft' },
    { size: 3, variant: 'surface' },
    { size: 1, variant: 'ghost' },
    { size: 3, variant: 'ghost' },
  ] as const)(
    'puts the chosen text over the trigger text: $variant, size $size',
    async (look) => {
      const { trigger, option } = setup({ value: 'banana', ...look });

      await openOnto(trigger, 'banana');

      const from = textBox(trigger, 'Banana');
      const to = textBox(option('banana'), 'Banana');
      expect(to.width).toBeCloseTo(from.width, 0);
      expect(Math.abs(to.left - from.left)).toBeLessThanOrEqual(1);
      expect(Math.abs(to.top - from.top)).toBeLessThanOrEqual(1);
    },
  );

  it('opens on the first option it can when nothing is chosen', async () => {
    const [apple, ...others] = FRUIT;
    const { trigger } = setup({
      options: [{ ...apple, disabled: true }, ...others],
    });

    await openOnto(trigger, 'banana');
  });

  it('scrolls a long list to line up inside whatever clips it', async () => {
    const { trigger, list, option } = setup({
      options: NUMBERS,
      value: '30',
      class: fixture.clip,
    });

    await openOnto(trigger, '30');

    const clip = trigger.closest(`.${fixture.clip}`)!.getBoundingClientRect();
    const box = list()!.getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(clip.top);
    expect(box.bottom).toBeLessThanOrEqual(clip.bottom);

    const from = textBox(trigger, 'Number 30');
    const to = textBox(option('30'), 'Number 30');
    expect(Math.abs(to.top - from.top)).toBeLessThanOrEqual(1);
  });

  it.each([
    { way: 'up', value: '0', by: 40 },
    { way: 'down', value: '59', by: -40 },
  ])('grows $way as it scrolls', async ({ value, by }) => {
    const { trigger, list, option } = setup({ options: NUMBERS, value });
    await openOnto(trigger, value);
    const before = list()!.getBoundingClientRect();
    const row = option(value).getBoundingClientRect();

    list()!.scrollBy(0, by);

    // The options move as far as they were scrolled, no further.
    await waitFor(() =>
      expect(list()!.offsetHeight).toBeCloseTo(before.height + 40, 0),
    );
    const after = list()!.getBoundingClientRect();
    const moved = option(value).getBoundingClientRect().top - row.top;
    expect(moved).toBeCloseTo(-by, 0);

    const [still, was] =
      by > 0 ? [after.bottom, before.bottom] : [after.top, before.top];
    expect(still).toBeCloseTo(was, 0);
  });

  it('stops growing at the edge, and scrolls from there', async () => {
    const { trigger, list, option } = setup({
      options: NUMBERS,
      value: '0',
      class: fixture.clip,
    });
    await openOnto(trigger, '0');

    await userEvent.keyboard('{End}');

    const clip = trigger.closest(`.${fixture.clip}`)!.getBoundingClientRect();
    await waitFor(() =>
      expect(list()!.getBoundingClientRect().top).toBeCloseTo(clip.top + 10, 0),
    );
    const within = list()!.getBoundingClientRect();
    const box = option('59').getBoundingClientRect();
    expect(within.bottom).toBeCloseTo(clip.bottom - 10, 0);
    expect(box.top).toBeGreaterThanOrEqual(within.top);
    expect(box.bottom).toBeLessThanOrEqual(within.bottom);
  });

  // --- Groups ---

  it('names a group by its label, and leaves the rest alone', async () => {
    const { trigger, option } = setup({ options: PRODUCE, value: 'any' });
    await openOnto(trigger, 'any');

    const groups = screen.getAllByRole('group');
    expect(groups).toEqual([screen.getByRole('group', { name: 'Fruit' })]);
    expect(groups[0]).toContainElement(option('apple'));
    expect(groups[0]).not.toContainElement(option('any'));
    expect(groups[0]).not.toContainElement(option('leek'));
  });

  it('lines up, moves, and chooses across groups', async () => {
    const { trigger, option, onValueChange } = setup({
      options: PRODUCE,
      value: 'orange',
    });
    expect(trigger).toHaveTextContent('Orange');
    await openOnto(trigger, 'orange');

    const from = textBox(trigger, 'Orange');
    const to = textBox(option('orange'), 'Orange');
    expect(Math.abs(to.top - from.top)).toBeLessThanOrEqual(1);

    await userEvent.keyboard('{ArrowDown}');
    expect(option('leek')).toHaveFocus();

    await userEvent.keyboard('{Home}{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('apple');
  });

  it('scrolls the first heading into view with its option', async () => {
    const { trigger, list, option } = setup({
      options: [{ label: 'Numbers', options: NUMBERS }],
      value: '30',
    });
    await openOnto(trigger, '30');

    await userEvent.keyboard('{Home}');

    expect(option('0')).toHaveFocus();
    expect(list()!.scrollTop).toBe(0);
  });

  // --- Choosing ---

  it('stays open after the click that opened it', async () => {
    const { trigger, list, onValueChange } = setup({ value: 'banana' });

    await openOnto(trigger, 'banana');

    expect(list()).not.toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('chooses on click, returning focus to the trigger', async () => {
    const { trigger, list, option, onValueChange } = setup({ value: 'apple' });

    await openOnto(trigger, 'apple');
    await userEvent.click(option('orange'));

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('orange');
    expect(list()).toBeNull();
    expect(trigger).toHaveTextContent('Orange');
    expect(trigger).toHaveFocus();
  });

  it('closes without a change when the chosen option is chosen', async () => {
    const { trigger, list, option, onValueChange } = setup({ value: 'apple' });

    await openOnto(trigger, 'apple');
    await userEvent.click(option('apple'));

    expect(list()).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('ignores a disabled option', async () => {
    const { trigger, list, option, onValueChange } = setup({ value: 'apple' });

    await openOnto(trigger, 'apple');
    option('grape').click();

    expect(list()).not.toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('chooses where a drag from the trigger lets go', async () => {
    const { trigger, list, option, onValueChange } = setup({ value: 'apple' });

    mouse('pointerdown', trigger);
    await waitFor(() => expect(option('apple')).toHaveFocus());
    mouse('pointerup', option('orange'));

    await waitFor(() => expect(list()).toBeNull());
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('orange');
  });

  it('closes when a drag lets go outside', async () => {
    const { trigger, list, outside, option, onValueChange } = setup({
      value: 'apple',
    });

    mouse('pointerdown', trigger);
    await waitFor(() => expect(option('apple')).toHaveFocus());
    mouse('pointerup', outside);

    await waitFor(() => expect(list()).toBeNull());
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('highlights the option under the mouse', async () => {
    const { trigger, option, list } = setup({ value: 'apple' });

    await openOnto(trigger, 'apple');
    await userEvent.hover(option('orange'));
    expect(option('orange')).toHaveFocus();

    await userEvent.hover(option('grape'));
    expect(list()).toHaveFocus();
  });

  // --- Keyboard ---

  it('moves between options, skipping disabled ones', async () => {
    const { trigger, option } = setup({ value: 'banana' });
    await openOnto(trigger, 'banana');

    await userEvent.keyboard('{ArrowDown}');
    expect(option('orange')).toHaveFocus();

    // No wrapping.
    await userEvent.keyboard('{ArrowDown}');
    expect(option('orange')).toHaveFocus();

    await userEvent.keyboard('{Home}');
    expect(option('apple')).toHaveFocus();

    await userEvent.keyboard('{End}{ArrowUp}');
    expect(option('banana')).toHaveFocus();
  });

  it('scrolls to the option it moves to', async () => {
    const { trigger, list, option } = setup({ options: NUMBERS, value: '30' });
    await openOnto(trigger, '30');

    for (const [key, value] of [
      ['{End}', '59'],
      ['{Home}', '0'],
    ]) {
      await userEvent.keyboard(key);

      const box = option(value).getBoundingClientRect();
      const within = list()!.getBoundingClientRect();
      expect(option(value)).toHaveFocus();
      expect(box.top).toBeGreaterThanOrEqual(within.top);
      expect(box.bottom).toBeLessThanOrEqual(within.bottom);
    }
  });

  it('keeps the highlight when scrolling under a still mouse', async () => {
    const { trigger, option } = setup({ options: NUMBERS, value: '30' });
    await openOnto(trigger, '30');
    await userEvent.hover(option('31'));

    await userEvent.keyboard('{End}');
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(option('59')).toHaveFocus();
  });

  it.each(['{Enter}', ' '])('opens and chooses with "%s"', async (key) => {
    const { trigger, list, option, onValueChange } = setup({ value: 'apple' });

    trigger.focus();
    await userEvent.keyboard(key);
    await waitFor(() => expect(option('apple')).toHaveFocus());
    await userEvent.keyboard(`{ArrowDown}${key}`);

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('banana');
    expect(list()).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it.each(['{ArrowDown}', '{ArrowUp}'])('opens with %s', async (key) => {
    const { trigger, option } = setup({ value: 'banana' });

    trigger.focus();
    await userEvent.keyboard(key);

    await waitFor(() => expect(option('banana')).toHaveFocus());
  });

  it('does not choose with the key still held from opening', async () => {
    const { trigger, list, option, onValueChange } = setup({ value: 'apple' });
    await openOnto(trigger, 'apple');

    option('apple').dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        repeat: true,
        bubbles: true,
      }),
    );

    expect(list()).not.toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('has nothing to choose once focus leaves the options', async () => {
    const { trigger, list, option, onValueChange } = setup({ value: 'banana' });
    await openOnto(trigger, 'banana');

    // As a press on the padding or a disabled option does.
    list()!.focus();
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(list()).not.toBeNull();

    await userEvent.keyboard('{ArrowDown}');
    expect(option('apple')).toHaveFocus();
  });

  it('keeps Tab in the list', async () => {
    const { trigger, list, option } = setup({ value: 'apple' });
    await openOnto(trigger, 'apple');

    await userEvent.keyboard('{Tab}');

    expect(option('apple')).toHaveFocus();
    expect(list()).not.toBeNull();
  });

  it('finds options by typing, spaces included', async () => {
    const { trigger, list, option } = setup({ options: NUMBERS, value: '0' });
    await openOnto(trigger, '0');

    await userEvent.keyboard('number 42');

    expect(option('42')).toHaveFocus();
    expect(list()).not.toBeNull();
  });

  it('changes the value by typing while closed', async () => {
    const { trigger, list, onValueChange } = setup({
      options: NUMBERS,
      value: '0',
    });

    trigger.focus();
    await userEvent.keyboard('number 42');

    expect(onValueChange).toHaveBeenLastCalledWith('42');
    expect(trigger).toHaveTextContent('Number 42');
    expect(list()).toBeNull();
  });

  it('skips disabled options when typing while closed', async () => {
    const { trigger, onValueChange } = setup({ value: 'apple' });

    trigger.focus();
    await userEvent.keyboard('g');

    expect(onValueChange).not.toHaveBeenCalled();
  });

  // --- Opening and closing ---

  it('opens again after a drag', async () => {
    const { trigger, list, outside, option } = setup({ value: 'apple' });

    mouse('pointerdown', trigger);
    await waitFor(() => expect(option('apple')).toHaveFocus());
    mouse('pointerup', outside);
    await waitFor(() => expect(list()).toBeNull());

    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(option('apple')).toHaveFocus());
  });

  it('does not open without options', async () => {
    const { trigger, list } = setup({ options: [] });

    await userEvent.click(trigger);
    expect(trigger).toHaveFocus();
    await userEvent.keyboard('{Enter}{ArrowDown}');

    expect(list()).toBeNull();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('is inert while loading, even by its label', () => {
    const { trigger, list } = setup({ skeleton: true });

    expect(trigger).toHaveAttribute('inert');
    expect(trigger).toHaveAttribute('aria-hidden', 'true');
    screen.getByText('Fruit').click();
    expect(list()).not.toBeInTheDocument();
  });

  it('does not open while disabled', async () => {
    const { trigger, list } = setup({ disabled: true });

    await userEvent.click(trigger, { force: true });

    expect(trigger).toBeDisabled();
    expect(list()).toBeNull();
  });

  it('closes on Escape, returning focus to the trigger', async () => {
    const { trigger, list } = setup({ value: 'apple' });

    await openOnto(trigger, 'apple');
    await userEvent.keyboard('{Escape}');

    expect(list()).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('closes on a press outside, leaving focus there', async () => {
    const { trigger, outside, list } = setup({ value: 'apple' });

    await openOnto(trigger, 'apple');
    await userEvent.click(outside);

    expect(list()).toBeNull();
    expect(outside).toHaveFocus();
  });

  it('closes when the window resizes', async () => {
    const { trigger, list } = setup({ value: 'apple' });
    const { innerWidth, innerHeight } = window;

    await openOnto(trigger, 'apple');
    await page.viewport(innerWidth - 50, innerHeight);

    await waitFor(() => expect(list()).toBeNull());
    await page.viewport(innerWidth, innerHeight);
  });

  it('works inside a label', async () => {
    const onValueChange = vi.fn<(value: string) => void>();
    render(() => (
      <label class={fixture.stage}>
        Fruit
        <Select
          testId="select"
          options={FRUIT}
          value="apple"
          onValueChange={onValueChange}
        />
      </label>
    ));

    await openOnto(screen.getByTestId('select'), 'apple');
    await userEvent.click(screen.getByTestId('select-list-orange'));

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('orange');
    expect(screen.queryByTestId('select-list')).toBeNull();
  });
});
