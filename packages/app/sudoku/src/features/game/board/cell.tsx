import { For, Show, type Component } from 'solid-js';
import { noteRowsOf } from './note-rows';
import type { BoardCell } from './sample';
import * as css from './cell.css';

interface CellProps {
  /** What the square holds. */
  cell: BoardCell;

  /** Its row, from 1. */
  row: number;

  /** Its column, from 1. */
  column: number;

  /** How it stands out, given what's selected. */
  highlight: keyof typeof css.highlight;

  /** Fires when the square is picked. */
  onSelect: () => void;
}

/** One square of the board: a digit, or the notes penciled into it. */
export const Cell: Component<CellProps> = (props) => {
  const kind = () => (props.cell.given ? 'given' : 'entered');

  const label = () => {
    const place = `Row ${props.row}, column ${props.column}`;
    const { digit, notes } = props.cell;
    if (digit !== undefined) return `${place}: ${digit}`;

    return notes.length > 0
      ? `${place}: notes ${notes.join(', ')}`
      : `${place}: empty`;
  };

  return (
    // A bare button: none of `Button`'s variants suit a square of a board.
    // eslint-disable-next-line custom/require-ui-primitives
    <button
      type="button"
      data-testid={`cell-${props.row}-${props.column}`}
      aria-label={label()}
      aria-pressed={props.highlight === 'selected' ? 'true' : 'false'}
      class={css.cell}
      onClick={() => props.onSelect()}
    >
      {/* Bare spans: `Text` can't fill a square, and stops short of the
          notes' size. */}
      {/* eslint-disable custom/require-ui-primitives */}
      <span
        class={[css.disc, css.digit[kind()], css.highlight[props.highlight]]}
      >
        <Show when={props.cell.digit === undefined} fallback={props.cell.digit}>
          <span class={css.notes}>
            <For each={noteRowsOf(props.cell.notes)}>
              {(row) => (
                <span class={css.noteRow}>
                  <For each={row}>{(note) => <span>{note}</span>}</For>
                </span>
              )}
            </For>
          </span>
        </Show>
      </span>
      {/* eslint-enable custom/require-ui-primitives */}
    </button>
  );
};
