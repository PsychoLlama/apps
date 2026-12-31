import { createMemo, For, Show, type Component } from 'solid-js';
import { assignInlineVars } from '@vanilla-extract/dynamic';
import type { SquareView } from '../game';
import { noteRowsOf } from './note-rows';
import * as css from './cell.css';

interface CellProps {
  /** What the square holds. */
  square: SquareView;

  /** Its row, from 1. */
  row: number;

  /** Its column, from 1. */
  column: number;

  /** How it stands out, given what's selected. */
  highlight: keyof typeof css.highlight;

  /** Whether the short lines beside it glow on and off. */
  glowing: boolean;

  /** Whether Tab stops here. Arrow keys reach the rest. */
  tabStop: boolean;

  /** Fires when the square gets focus. */
  onFocus: () => void;

  /** Fires when the square is picked. */
  onSelect: () => void;
}

/** Between one number and another, at random. */
const between = (low: number, high: number) =>
  low + Math.random() * (high - low);

/** When a square's lines glow and how slowly, so that no two match. */
const createGlow = () =>
  assignInlineVars({
    [css.leftPace]: String(between(2, 4)),
    [css.leftWait]: String(between(0, 4)),
    [css.topPace]: String(between(2, 4)),
    [css.topWait]: String(between(0, 4)),
  });

/** One square of the board: a digit, or the notes penciled into it. */
export const Cell: Component<CellProps> = (props) => {
  const kind = () => (props.square.given ? 'given' : 'entered');

  const glow = createMemo(() => (props.glowing ? createGlow() : undefined));

  const label = () => {
    const place = `Row ${props.row}, column ${props.column}`;
    const { digit, notes } = props.square;
    if (digit !== undefined) {
      return `${place}: ${digit}${props.square.flagged ? ', flagged' : ''}`;
    }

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
      tabindex={props.tabStop ? 0 : -1}
      class={[css.cell, { [css.glowing]: props.glowing }]}
      style={glow()}
      onFocus={() => props.onFocus()}
      onClick={() => props.onSelect()}
    >
      {/* Bare spans: `Text` can't fill a square, and stops short of the
          notes' size. */}
      {/* eslint-disable custom/require-ui-primitives */}
      <span
        class={[
          css.disc,
          css.digit[kind()],
          css.highlight[props.highlight],
          { [css.flagged[props.highlight]]: props.square.flagged === true },
        ]}
      >
        <Show
          when={props.square.digit === undefined}
          fallback={props.square.digit}
        >
          <span class={css.notes}>
            <For each={noteRowsOf(props.square.notes)} keyed={false}>
              {(row) => (
                <span class={css.noteRow}>
                  <For each={row()}>{(note) => <span>{note}</span>}</For>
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
