import { For, Show, type Component } from 'solid-js';
import { Flex, IconButton, Text } from '@lib/ui';
import IconErase from 'virtual:icons/mdi/close';
import type { SquareView } from './game';
import { controls } from './game-view.css';
import * as css from './keypad.css';

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

interface KeypadProps {
  /**
   * The board's squares, to count how many of each digit are left.
   * `undefined` hides the counts, for when there's no puzzle yet or the
   * player turned them off.
   */
  squares: readonly SquareView[] | undefined;

  /** The digit highlighted on the board, if any. */
  selectedDigit: number | undefined;

  /** Fires with a digit when its key is pressed. */
  onPress: (digit: number) => void;

  /** Fires when the erase key is pressed. */
  onErase: () => void;
}

/** How many more of a digit the board needs. Negative if it has extras. */
const countRemaining = (squares: readonly SquareView[], digit: number) =>
  9 - squares.filter((square) => square.digit === digit).length;

/** The digits, with how many of each may be left, and a key to erase. */
export const Keypad: Component<KeypadProps> = (props) => (
  <Flex as="section" aria-label="Keypad" class={[css.keypad, controls]}>
    <For each={DIGITS}>
      {(digit) => {
        const remaining = () =>
          props.squares ? countRemaining(props.squares, digit) : 0;
        const selected = () => props.selectedDigit === digit;

        return (
          <IconButton
            testId={`digit-${digit}`}
            aria-label={
              remaining() > 0
                ? `${digit}, ${remaining()} remaining`
                : String(digit)
            }
            size={4}
            variant="outline"
            color="neutral"
            radius="full"
            class={[css.key, css.digit, { [css.selected]: selected() }]}
            aria-pressed={selected() ? 'true' : 'false'}
            onClick={() => props.onPress(digit)}
          >
            {digit}

            <Show when={remaining() > 0}>
              <Text
                as="span"
                size={1}
                weight="regular"
                color="lowContrast"
                align="center"
                selectable={false}
                class={css.remaining}
              >
                {remaining()}
              </Text>
            </Show>
          </IconButton>
        );
      }}
    </For>

    <IconButton
      testId="erase"
      aria-label="Erase"
      size={4}
      variant="outline"
      color="neutral"
      radius="full"
      class={css.key}
      onClick={() => props.onErase()}
    >
      <IconErase aria-hidden="true" />
    </IconButton>
  </Flex>
);
