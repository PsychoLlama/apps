import { For, Show, type Component } from 'solid-js';
import { Flex, IconButton, Text } from '@lib/ui';
import IconEraser from 'virtual:icons/mdi/eraser';
import IconPencil from 'virtual:icons/mdi/pencil';
import IconUndo from 'virtual:icons/mdi/undo';
import type { BoardCell } from './board/sample';
import * as css from './keypad.css';

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

interface KeypadProps {
  /** The board's squares, to count how many of each digit are left. */
  cells: readonly BoardCell[];

  /** The digit highlighted on the board, if any. */
  selectedDigit: number | undefined;

  /** Fires with a digit when its key is pressed. */
  onSelect: (digit: number) => void;
}

/** How many more of a digit the board needs. Negative if it has extras. */
const countRemaining = (cells: readonly BoardCell[], digit: number) =>
  9 - cells.filter((cell) => cell.digit === digit).length;

/** Picks a digit to highlight. Will fill in squares once games are real. */
export const Keypad: Component<KeypadProps> = (props) => (
  <Flex
    as="section"
    direction="column"
    gap={5}
    class={css.keypad}
    aria-label="Keypad"
  >
    <Flex as="div" class={css.keys}>
      <For each={DIGITS}>
        {(digit) => {
          const remaining = () => countRemaining(props.cells, digit);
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
              onClick={() => props.onSelect(digit)}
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
      >
        <IconEraser aria-hidden="true" />
      </IconButton>
    </Flex>

    <Flex as="div" justify="center" gap={8}>
      <IconButton
        testId="notes"
        aria-label="Notes"
        variant="ghost"
        color="neutral"
      >
        <IconPencil width="24" height="24" aria-hidden="true" />
      </IconButton>

      <IconButton
        testId="undo"
        aria-label="Undo"
        variant="ghost"
        color="neutral"
      >
        <IconUndo width="24" height="24" aria-hidden="true" />
      </IconButton>
    </Flex>
  </Flex>
);
