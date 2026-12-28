/**
 * The form half of `Select`: a real `<select>` the browser can submit,
 * validate, and autofill. It covers the trigger, unseen, and never keeps
 * focus.
 *
 * Deviations are recorded on `Select`.
 */

import { For, createEffect, untrack } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { type SelectOption } from './options';
import * as css from './select.css';

/** The native attributes a form reads. */
export type NativeSelectAttributes = Pick<
  JSX.SelectHTMLAttributes<HTMLSelectElement>,
  'autocomplete' | 'disabled' | 'form' | 'name' | 'required'
>;

/** `NativeSelect` props. */
interface NativeSelectProps extends NativeSelectAttributes {
  options: ReadonlyArray<SelectOption>;
  value: string | undefined;

  /** Fires with an option's index when the browser fills one in. */
  onFill: (index: number) => void;

  /** Takes focus on the select's behalf. */
  onFocus: () => void;
}

/** A hidden `<select>` holding the same value as the trigger. */
export const NativeSelect = (props: NativeSelectProps) => {
  let select!: HTMLSelectElement;

  const chosen = () =>
    props.options.findIndex((option) => option.value === props.value);

  // Changing a select from script is silent, so a form listening for
  // changes has to be told. The listeners run on the spot, and what they
  // read is their own business.
  createEffect(
    () => props.value,
    () => {
      const change = new Event('change', { bubbles: true });
      untrack(() => select.dispatchEvent(change));
    },
    { defer: true },
  );

  const onChange = (event: Event & { currentTarget: HTMLSelectElement }) => {
    // The first option stands for nothing being chosen.
    const filled = event.currentTarget.selectedIndex - 1;
    if (filled === chosen()) return;

    // The value is the caller's to change. Put it back, and let the effect
    // above announce it if they do.
    event.stopPropagation();
    event.currentTarget.selectedIndex = chosen() + 1;
    if (filled >= 0) props.onFill(filled);
  };

  return (
    <select
      ref={select}
      class={css.native}
      aria-hidden="true"
      tabindex={-1}
      name={props.name}
      form={props.form}
      required={props.required}
      disabled={props.disabled}
      autocomplete={props.autocomplete}
      onChange={onChange}
      // The browser focuses a field that fails validation.
      onFocus={() => props.onFocus()}
    >
      {/* `defaultSelected` follows the value too, so resetting the form
          leaves it matching what the trigger shows. */}
      <option
        value=""
        defaultSelected={chosen() === -1}
        selected={chosen() === -1}
      />
      <For each={props.options} keyed={false}>
        {(option, index) => (
          <option
            value={option().value}
            disabled={option().disabled}
            defaultSelected={index === chosen()}
            selected={index === chosen()}
          >
            {option().label}
          </option>
        )}
      </For>
    </select>
  );
};
