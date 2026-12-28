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
  createUniqueId,
  untrack,
  type Accessor,
} from 'solid-js';
import type { JSX } from '@solidjs/web';
import { assignInlineVars } from '@vanilla-extract/dynamic';
import {
  NO_SCROLL,
  navigationTarget,
  nextTypeaheadMatch,
} from '../_internal/list-navigation';
import { createTypeahead } from '../_internal/typeahead';
import { roundByDevicePixel } from '../_internal/floating-ui/tether/pixel-ratio';
import { useComputePosition } from '../_internal/floating-ui/tether/use-compute-position';
import { growthAfterScroll, type SelectLayout } from './layout';
import {
  toSections,
  type SelectEntry,
  type SelectOption,
  type SelectSection,
} from './options';
import { Option } from './option';
import { OVERLAY, overlay } from './overlay';
import * as css from './select.css';

/** Metrics and type on a 1–3 scale. */
export type SelectSize = 1 | 2 | 3;

/** How the highlighted option is painted. */
export type SelectListVariant = 'solid' | 'soft';

/** `SelectList` props. */
interface SelectListProps {
  id: string;
  testId: string;

  /** Id of the trigger, which names the list. */
  labelledBy: string;

  /** The options as given, groups and all. What the list lays out. */
  entries: ReadonlyArray<SelectEntry>;

  /** Every option in order. What indexes count through. */
  options: ReadonlyArray<SelectOption>;

  value: string | undefined;

  size: SelectSize;
  variant: SelectListVariant;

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

/** A stretch of options, under its heading if it has one. */
const Section = (props: { section: SelectSection; children: JSX.Element }) => {
  const labelId = createUniqueId();
  const labelled = () => props.section.label !== undefined;

  return (
    <span
      class={css.section}
      role={labelled() ? 'group' : undefined}
      aria-labelledby={labelled() ? labelId : undefined}
    >
      <Show when={labelled()}>
        <span id={labelId} class={css.label}>
          {props.section.label}
        </span>
      </Show>
      {props.children}
    </span>
  );
};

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

  const sections = createMemo(() => toSections(props.entries));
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

  // How much taller than its layout the list has grown.
  const [growth, setGrowth] = createSignal(0);

  /** Grow into the room that's left, rather than scroll. */
  const onScroll = () => {
    const element = list();
    const measured = layout();
    if (!element || !measured) return;

    const { scrollHeight, scrollTop } = element;
    const height = measured.height + growth();
    const more = growthAfterScroll(measured, {
      height,
      scrollHeight,
      scrollTop,
    });

    if (more === 0) return;
    setGrowth(growth() + more);

    // Pinned at the bottom, growing moves the options up by itself. Take
    // that much back from the scroll, or they'd move twice as far.
    if (measured.edge === 'bottom') element.scrollTop = scrollTop - more;
  };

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
        [css.listHeight]: px(measured.height + growth()),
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

    // A heading over the first option would otherwise stay out of reach.
    const element = list();
    if (index === 0 && element) element.scrollTop = 0;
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

  // --- Highlight ---

  // Only the highlighted option gives it up. Scrolling from the keyboard
  // slides others out from under a still mouse.
  const highlight = (index: number, on: boolean) => {
    if (on) setHighlighted(index);
    else if (highlighted() === index) setHighlighted(undefined);
  };

  return (
    <span
      ref={setList}
      id={props.id}
      role="listbox"
      aria-labelledby={props.labelledBy}
      tabindex={-1}
      class={[
        css.list,
        css.listSize[props.size],
        css.listVariant[props.variant],
      ]}
      style={inlineVars()}
      data-edge={layout()?.edge}
      data-testid={props.testId}
      onKeyDown={onKeyDown}
      onScroll={onScroll}
      // A press on the padding or a disabled option lands here.
      onFocus={() => setHighlighted(undefined)}
    >
      <For each={sections()} keyed={false}>
        {(section, position) => (
          <>
            <Show when={position > 0}>
              <span class={css.separator} aria-hidden="true" />
            </Show>
            <Section section={section()}>
              <For each={section().options} keyed={false}>
                {(option, offset) => {
                  const index = () => section().start + offset;
                  const isAnchor = untrack(index) === anchor;
                  const [element, setElement] = createSignal<HTMLElement>();

                  // Options added above move this one along.
                  createEffect(
                    () => [element(), index()] as const,
                    ([current, position]) => {
                      if (current) elements[position] = current;
                    },
                  );

                  return (
                    <Option
                      testId={`${props.testId}-${option().value}`}
                      option={option()}
                      chosen={option().value === props.value}
                      ref={(current) => {
                        setElement(current);
                        if (isAnchor) setAnchorOption(current);
                      }}
                      textRef={(text) => {
                        if (isAnchor) setAnchorText(text);
                      }}
                      onChoose={() => props.onChoose(index())}
                      onHighlight={(on) => highlight(index(), on)}
                    />
                  );
                }}
              </For>
            </Section>
          </>
        )}
      </For>
    </span>
  );
};
