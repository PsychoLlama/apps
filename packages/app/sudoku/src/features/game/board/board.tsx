import { For, type Component } from 'solid-js';
import { Flex } from '@lib/ui';
import type { SquareView } from '../game';
import { Cell } from './cell';
import * as css from './board.css';

interface BoardProps {
  /** All 81 squares, row by row. */
  squares: readonly SquareView[];

  /** Position of the selected square, if one is. */
  selectedSquare: number | undefined;

  /** The digit to highlight wherever it appears. */
  selectedDigit: number | undefined;

  /** Fires with a square's position when it's picked. */
  onSelect: (index: number) => void;
}

const rowOf = (index: number) => Math.floor(index / 9);
const columnOf = (index: number) => index % 9;

/**
 * The Sudoku board. Fills in the selected square, and every copy of the
 * selected digit, penciled ones included.
 */
export const Board: Component<BoardProps> = (props) => {
  const highlight = (square: SquareView, index: number) => {
    if (index === props.selectedSquare) return 'selected';

    const digit = props.selectedDigit;
    if (digit === undefined) return 'none';

    return square.digit === digit || square.notes.includes(digit)
      ? 'match'
      : 'none';
  };

  return (
    <Flex as="section" aria-label="Board" class={css.board}>
      <For each={props.squares}>
        {(square, index) => (
          <Cell
            square={square}
            row={rowOf(index()) + 1}
            column={columnOf(index()) + 1}
            highlight={highlight(square, index())}
            onSelect={() => props.onSelect(index())}
          />
        )}
      </For>
    </Flex>
  );
};
