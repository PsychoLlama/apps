import { For, type Component } from 'solid-js';
import { Flex } from '@lib/ui';
import { Cell } from './cell';
import type { BoardCell } from './sample';
import * as css from './board.css';

interface BoardProps {
  /** All 81 squares, row by row. */
  cells: readonly BoardCell[];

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
  const highlight = (cell: BoardCell, index: number) => {
    if (index === props.selectedSquare) return 'selected';

    const digit = props.selectedDigit;
    if (digit === undefined) return 'none';

    return cell.digit === digit || cell.notes.includes(digit)
      ? 'match'
      : 'none';
  };

  return (
    <Flex as="section" aria-label="Board" class={css.board}>
      <For each={props.cells}>
        {(cell, index) => (
          <Cell
            cell={cell}
            row={rowOf(index()) + 1}
            column={columnOf(index()) + 1}
            highlight={highlight(cell, index())}
            onSelect={() => props.onSelect(index())}
          />
        )}
      </For>
    </Flex>
  );
};
