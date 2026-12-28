/** A row of `Select`'s list. Deviations are recorded on `Select`. */

import { Show } from 'solid-js';
import IconCheck from 'virtual:icons/mdi/check-bold';
import { type SelectOption } from './options';
import * as css from './select.css';

/** `Option` props. */
interface OptionProps {
  testId: string;
  option: SelectOption;

  /** Whether it holds the select's value. */
  chosen: boolean;

  ref: (element: HTMLElement) => void;

  /** The label's element, which lines up with the trigger's text. */
  textRef: (element: HTMLElement) => void;

  onChoose: () => void;

  /** Fires with whether the option should have the highlight. */
  onHighlight: (highlighted: boolean) => void;
}

/** One choice in the list. */
export const Option = (props: OptionProps) => {
  const isMouse = (event: PointerEvent) => event.pointerType === 'mouse';

  return (
    <span
      ref={(element) => props.ref(element)}
      role="option"
      // A disabled option isn't focusable, so a press on it lands on the
      // list and nothing highlights.
      tabindex={props.option.disabled ? undefined : -1}
      aria-selected={props.chosen ? 'true' : 'false'}
      aria-disabled={props.option.disabled ? 'true' : undefined}
      class={css.option}
      data-testid={props.testId}
      onClick={() => {
        if (!props.option.disabled) props.onChoose();
      }}
      // A tap focuses the option before it chooses it.
      onFocus={() => props.onHighlight(true)}
      // Move rather than enter, so the highlight comes back to the option
      // under a still mouse after the keyboard has moved it.
      onPointerMove={(event) => {
        if (isMouse(event) && !props.option.disabled) props.onHighlight(true);
      }}
      onPointerLeave={(event) => {
        if (isMouse(event)) props.onHighlight(false);
      }}
    >
      <Show when={props.chosen}>
        <span class={css.indicator} aria-hidden="true">
          <IconCheck class={css.indicatorIcon} />
        </span>
      </Show>
      <span ref={(text) => props.textRef(text)} class={css.optionText}>
        {props.option.label}
      </span>
    </span>
  );
};
