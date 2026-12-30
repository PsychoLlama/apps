import { For, type Component } from 'solid-js';
import { Flex } from '@lib/ui';
import { Cell } from './cell';
import type { BoardCell } from './sample';
import * as css from './board.css';

interface BoardProps {
  /** All 81 squares, row by row. */
  cells: readonly BoardCell[];

  /** Position of the selected square. */
  selected: number;
}

const rowOf = (index: number) => Math.floor(index / 9);
const columnOf = (index: number) => index % 9;

/**
 * The Sudoku board. Rings the selected square, and colors every other copy
 * of its digit.
 */
export const Board: Component<BoardProps> = (props) => {
  const highlight = (cell: BoardCell, index: number) => {
    if (index === props.selected) return 'selected';

    const digit = props.cells[props.selected]?.digit;
    return digit !== undefined && cell.digit === digit ? 'match' : 'none';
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
          />
        )}
      </For>
    </Flex>
  );
};
