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
import { NO_SCROLL } from '../_internal/menu/navigation';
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
interface SelectListProps<Value extends string> {
  id: string;
  testId: string;

  /** Id of the trigger, which names the list. */
  labelledBy: string;

  options: ReadonlyArray<SelectOption<Value>>;
  value: Value | undefined;

  /** The trigger, which the list covers. */
  trigger: Accessor<HTMLElement | undefined>;

  /** The trigger's text, which the chosen option's text lands on. */
  valueText: Accessor<HTMLElement | undefined>;

  onChoose: (value: Value) => void;
}

const px = (value: number) => `${roundByDevicePixel(value)}px`;

/** The options, floating over the trigger. */
export const SelectList = <Value extends string>(
  props: SelectListProps<Value>,
) => {
  const [list, setList] = createSignal<HTMLElement>();

  // The option that opens over the trigger: the chosen one, or else the
  // first that could be. Settled as the list opens, so it holds still
  // from then on.
  const anchorIndex = untrack(() => {
    const chosen = props.options.findIndex(
      (option) => option.value === props.value,
    );

    return chosen === -1
      ? Math.max(
          props.options.findIndex((option) => !option.disabled),
          0,
        )
      : chosen;
  });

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

  // Focus waits for the layout: a hidden list can't take it.
  createEffect(
    () => [list(), anchorOption(), layout()] as const,
    ([element, option, measured]) => {
      if (!element || !measured) return;

      element.scrollTop = measured.scrollTop;
      const focusable = option?.getAttribute('aria-disabled') !== 'true';
      (focusable && option ? option : element).focus(NO_SCROLL);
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
    >
      <For each={props.options}>
        {(option, index) => {
          const isAnchor = untrack(index) === anchorIndex;
          const chosen = () => option.value === props.value;

          return (
            <span
              ref={(element) => {
                if (isAnchor) setAnchorOption(element);
              }}
              role="option"
              // A disabled option isn't focusable, so a press on it lands
              // on the list and nothing highlights.
              tabindex={option.disabled ? undefined : -1}
              aria-selected={chosen() ? 'true' : 'false'}
              aria-disabled={option.disabled ? 'true' : undefined}
              class={css.option}
              data-testid={`${props.testId}-${option.value}`}
              onClick={() => {
                if (!option.disabled) props.onChoose(option.value);
              }}
              // Move rather than enter, so focus comes back to the option
              // under a still mouse after the keyboard has moved it.
              onPointerMove={(event) => {
                if (!isMouse(event)) return;

                const element = event.currentTarget;
                if (option.disabled) list()?.focus(NO_SCROLL);
                else if (document.activeElement !== element)
                  element.focus(NO_SCROLL);
              }}
              onPointerLeave={(event) => {
                if (isMouse(event)) list()?.focus(NO_SCROLL);
              }}
            >
              <Show when={chosen()}>
                <span class={css.indicator} aria-hidden="true">
                  <IconCheck class={css.indicatorIcon} />
                </span>
              </Show>
              <span
                ref={(element) => {
                  if (isAnchor) setAnchorText(element);
                }}
                class={css.optionText}
              >
                {option.label}
              </span>
            </span>
          );
        }}
      </For>
    </span>
  );
};
