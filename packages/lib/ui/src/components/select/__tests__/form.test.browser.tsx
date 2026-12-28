/**
 * Form tests for Select: what the browser submits, blocks, resets, and
 * fills in. A real browser, since the platform does all of it.
 */

import { createSignal } from 'solid-js';
import { render, screen, waitFor } from '@solidjs/testing-library';
import Select, { type SelectOption, type SelectProps } from '../select';

const FRUIT: ReadonlyArray<SelectOption> = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
];

/** A select in a form, holding its own value unless told to refuse. */
const setup = (
  props: Partial<SelectProps> & { refuse?: boolean; fieldset?: boolean } = {},
) => {
  const { refuse, fieldset, value: initial, ...rest } = props;
  const [value, setValue] = createSignal(initial);
  const onValueChange = vi.fn<(value: string) => void>((next) => {
    if (!refuse) setValue(next);
  });
  const onFormChange = vi.fn<(value: unknown) => void>();

  const { container } = render(() => (
    <form
      data-testid="form"
      onChange={(event) =>
        onFormChange(new FormData(event.currentTarget).get('fruit'))
      }
    >
      <fieldset disabled={fieldset}>
        <Select
          testId="select"
          aria-label="Fruit"
          name="fruit"
          options={FRUIT}
          value={value()}
          onValueChange={onValueChange}
          {...rest}
        />
      </fieldset>
    </form>
  ));

  const form = screen.getByTestId<HTMLFormElement>('form');

  return {
    form,
    trigger: screen.getByTestId('select'),
    native: () => container.querySelector('select'),
    submitted: () => new FormData(form).get('fruit'),
    setValue,
    onValueChange,
    onFormChange,
  };
};

/** Fill in a value the way autofill does. */
const fill = (native: HTMLSelectElement, value: string) => {
  native.value = value;
  native.dispatchEvent(new Event('change', { bubbles: true }));
};

describe('Select in a form', () => {
  it('submits the chosen value', async () => {
    const { submitted, setValue } = setup({ value: 'apple' });
    expect(submitted()).toBe('apple');

    setValue('banana');
    await waitFor(() => expect(submitted()).toBe('banana'));

    setValue(undefined);
    await waitFor(() => expect(submitted()).toBe(''));
  });

  it('leaves the native select out when no form needs it', () => {
    expect(setup({ name: undefined }).native()).toBeNull();
  });

  it('hides the native select from assistive tech', () => {
    setup({ value: 'apple' });

    expect(screen.getAllByRole('combobox')).toEqual([
      screen.getByTestId('select'),
    ]);
  });

  it('submits nothing while disabled', () => {
    expect(setup({ value: 'apple', disabled: true }).submitted()).toBeNull();
  });

  it('does not open in a disabled fieldset', async () => {
    const { trigger } = setup({ value: 'apple', fieldset: true });

    trigger.dispatchEvent(
      new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true }),
    );
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(screen.queryByTestId('select-list')).toBeNull();
  });

  it('blocks the form until a required value is chosen', async () => {
    const { form, trigger, setValue } = setup({ required: true });

    expect(trigger).toHaveAttribute('aria-required', 'true');
    expect(form.reportValidity()).toBe(false);
    await waitFor(() => expect(trigger).toHaveFocus());

    setValue('apple');
    await waitFor(() => expect(form.checkValidity()).toBe(true));
  });

  it('tells the form once when the value changes', async () => {
    const { setValue, onFormChange } = setup({ value: 'apple' });
    expect(onFormChange).not.toHaveBeenCalled();

    setValue('banana');

    await waitFor(() =>
      expect(onFormChange).toHaveBeenCalledExactlyOnceWith('banana'),
    );
  });

  it('takes a value the browser fills in', async () => {
    const { native, trigger, submitted, onValueChange, onFormChange } = setup();

    fill(native()!, 'banana');

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('banana');
    await waitFor(() => expect(trigger).toHaveTextContent('Banana'));
    expect(submitted()).toBe('banana');
    expect(onFormChange).toHaveBeenCalledExactlyOnceWith('banana');
  });

  it('keeps its value when the caller refuses one', async () => {
    const { native, trigger, submitted, onFormChange } = setup({
      value: 'apple',
      refuse: true,
    });

    fill(native()!, 'banana');
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(trigger).toHaveTextContent('Apple');
    expect(submitted()).toBe('apple');
    expect(onFormChange).not.toHaveBeenCalled();
  });

  it('still submits what it shows after a reset', async () => {
    const { form, trigger, submitted, setValue } = setup({ value: 'apple' });
    setValue('banana');
    await waitFor(() => expect(submitted()).toBe('banana'));

    form.reset();

    expect(trigger).toHaveTextContent('Banana');
    expect(submitted()).toBe('banana');
  });
});
