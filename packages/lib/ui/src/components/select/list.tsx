/**
 * The open half of `Select`: the listbox, its options, and the
 * measurement that lays it over the trigger. Mounted once per open, so
 * everything here starts fresh each time.
 *
 * Deviations are recorded on `Select`.
 */

import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  untrack,
  type Accessor,
} from 'solid-js';
import { assignInlineVars } from '@vanilla-extract/dynamic';
import IconCheck from 'virtual:icons/mdi/check-bold';
import {
  NO_SCROLL,
  navigationTarget,
  nextTypeaheadMatch,
} from '../_internal/list-navigation';
import { createTypeahead } from '../_internal/typeahead';
import { roundByDevicePixel } from '../_internal/floating-ui/tether/pixel-ratio';
import { useComputePosition } from '../_internal/floating-ui/tether/use-compute-position';
import { type SelectLayout } from './layout';
import { OVERLAY, overlay } from './overlay';
import * as css from './select.css';

/** One choice in a `Select`. */
export interface SelectOption<Value extends string = string> {
  /** What choosing the option reports. Unique within the select. */
  value: Value;

  /** Text shown for the option, and in the trigger once it's chosen. */
  label: string;

  /** Shows the option but keeps it from being chosen. @default false */
  disabled?: boolean;
}

/** `SelectList` props. */
interface SelectListProps {
  id: string;
  testId: string;

  /** Id of the trigger, which names the list. */
  labelledBy: string;

  options: ReadonlyArray<SelectOption>;
  value: string | undefined;

  /** The trigger, which the list covers. */
  trigger: Accessor<HTMLElement | undefined>;

  /** The trigger's text, which the chosen option's text lands on. */
  valueText: Accessor<HTMLElement | undefined>;

  /** Fires with the index of the option that was chosen. */
  onChoose: (index: number) => void;
}

/** Keys that move between options. Paging is left to the browser. */
const NAVIGATION_KEYS: ReadonlySet<string> = new Set([
  'ArrowDown',
  'ArrowUp',
  'Home',
  'End',
]);

const px = (value: number) => `${roundByDevicePixel(value)}px`;

/** The options, floating over the trigger. */
export const SelectList = (props: SelectListProps) => {
  const [list, setList] = createSignal<HTMLElement>();

  /** Indexes of the options that can be chosen. */
  const enabled = () =>
    Array.from(props.options.keys()).filter(
      (index) => !props.options[index].disabled,
    );

  // The option that opens over the trigger: the chosen one, or else the
  // first that could be. Settled as the list opens, so it holds still
  // from then on.
  const anchor = untrack(() => {
    const chosen = props.options.findIndex(
      (option) => option.value === props.value,
    );

    return chosen === -1 ? (enabled().at(0) ?? 0) : chosen;
  });

  // Index of the option with focus. The keyboard and mouse move this, and
  // focus follows. With nothing highlighted, the list holds focus itself.
  const [highlighted, setHighlighted] = createSignal(
    untrack(() => (enabled().includes(anchor) ? anchor : undefined)),
  );

  const elements: HTMLElement[] = [];
  const [anchorOption, setAnchorOption] = createSignal<HTMLElement>();
  const [anchorText, setAnchorText] = createSignal<HTMLElement>();

  const middleware = createMemo(() => {
    const value = props.valueText();
    const option = anchorOption();
    const optionText = anchorText();

    return value && option && optionText
      ? [overlay({ value, option, optionText })]
      : [];
  });

  // The layout is the middleware's alone. The placement is a formality.
  const { measurement, compute } = useComputePosition({
    anchor: () => props.trigger(),
    subject: list,
    side: () => 'bottom',
    align: () => 'start',
    middleware,
  });

  const layout = () =>
    measurement()?.middlewareData[OVERLAY] as SelectLayout | undefined;

  // Measured once. The list shares a positioning context with its
  // trigger, so the two move together from here.
  createEffect(
    () => list(),
    (element) => {
      if (element) void compute();
    },
  );

  createEffect(
    () => [list(), layout()] as const,
    ([element, measured]) => {
      if (element && measured) element.scrollTop = measured.scrollTop;
    },
  );

  // Focus waits for the layout: a hidden list can't take it.
  createEffect(
    () => [list(), layout(), highlighted()] as const,
    ([element, measured, index]) => {
      if (!measured) return;

      const focused = index === undefined ? element : elements[index];
      focused?.focus(NO_SCROLL);
    },
  );

  const inlineVars = () => {
    const measured = layout();

    return (
      measured &&
      assignInlineVars({
        [css.listLeft]: px(measured.left),
        [css.listInset]: px(measured.inset),
        [css.listMinWidth]: px(measured.minWidth),
        [css.listHeight]: px(measured.height),
        [css.listMaxHeight]: px(measured.maxHeight),
      })
    );
  };

  // --- Keyboard ---

  const typeahead = createTypeahead();

  /** Highlight from the keyboard, which can reach past what's in view. */
  const moveTo = (index: number | undefined) => {
    if (index === undefined) return;

    setHighlighted(index);
    elements[index].scrollIntoView({ block: 'nearest' });
  };

  const search = (key: string) => {
    const indexes = enabled();
    const match = nextTypeaheadMatch(
      indexes.map((index) => props.options[index].label),
      typeahead.push(key),
      indexes.findIndex((index) => index === highlighted()),
    );

    if (match !== undefined) moveTo(indexes[match]);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const modified = event.ctrlKey || event.altKey || event.metaKey;
    const choosing =
      event.key === 'Enter' || (event.key === ' ' && !typeahead.active());

    if (choosing) {
      // The key that opened the list may still be held down.
      const index = highlighted();
      if (!event.repeat && index !== undefined) props.onChoose(index);
    } else if (event.key.length === 1 && !modified) {
      search(event.key);
    } else if (NAVIGATION_KEYS.has(event.key)) {
      moveTo(navigationTarget(enabled(), highlighted(), event.key));
    } else if (event.key !== 'Tab') {
      // Tab is claimed too: the list isn't navigated with it.
      return;
    }

    event.preventDefault();
  };

  // --- Pointer ---

  const isMouse = (event: PointerEvent) => event.pointerType === 'mouse';

  return (
    <span
      ref={setList}
      id={props.id}
      role="listbox"
      aria-labelledby={props.labelledBy}
      tabindex={-1}
      class={css.list}
      style={inlineVars()}
      data-edge={layout()?.edge}
      data-testid={props.testId}
      onKeyDown={onKeyDown}
      // A press on the padding or a disabled option lands here.
      onFocus={() => setHighlighted(undefined)}
    >
      <For each={props.options} keyed={false}>
        {(option, index) => {
          const chosen = () => option().value === props.value;

          return (
            <span
              ref={(element) => {
                elements[index] = element;
                if (index === anchor) setAnchorOption(element);
              }}
              role="option"
              // A disabled option isn't focusable, so a press on it lands
              // on the list and nothing highlights.
              tabindex={option().disabled ? undefined : -1}
              aria-selected={chosen() ? 'true' : 'false'}
              aria-disabled={option().disabled ? 'true' : undefined}
              class={css.option}
              data-testid={`${props.testId}-${option().value}`}
              onClick={() => {
                if (!option().disabled) props.onChoose(index);
              }}
              // A tap focuses the option before it chooses it.
              onFocus={() => setHighlighted(index)}
              // Move rather than enter, so the highlight comes back to the
              // option under a still mouse after the keyboard has moved it.
              onPointerMove={(event) => {
                if (isMouse(event))
                  setHighlighted(option().disabled ? undefined : index);
              }}
              // Only the highlighted option gives it up. Scrolling from the
              // keyboard slides others out from under a still mouse.
              onPointerLeave={(event) => {
                if (isMouse(event) && highlighted() === index)
                  setHighlighted(undefined);
              }}
            >
              <Show when={chosen()}>
                <span class={css.indicator} aria-hidden="true">
                  <IconCheck class={css.indicatorIcon} />
                </span>
              </Show>
              <span
                ref={(element) => {
                  if (index === anchor) setAnchorText(element);
                }}
                class={css.optionText}
              >
                {option().label}
              </span>
            </span>
          );
        }}
      </For>
    </span>
  );
};
