import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import type { SquareView } from '../game';
import {
  $digitSelected,
  $selection,
  $selectionCleared,
  $squareSelected,
  selectedDigitOf,
} from '../selection';

const square = (digit?: number): SquareView => ({
  digit,
  given: false,
  notes: [],
});

describe('selection', () => {
  it('follows the last square or digit picked', async () => {
    await using effects = createTestController();
    const selection = effects.use($selection);
    const selectSquare = effects.use($squareSelected);
    const selectDigit = effects.use($digitSelected);
    const clearSelection = effects.use($selectionCleared);

    selectSquare(12);
    flush();
    expect(selection()).toEqual({ kind: 'square', index: 12 });

    selectDigit(4);
    flush();
    expect(selection()).toEqual({ kind: 'digit', digit: 4 });

    clearSelection();
    flush();
    expect(selection()).toBe(undefined);
  });
});

describe('selectedDigitOf', () => {
  const cells = [square(7), square()];

  it('reads the digit in the picked square', () => {
    expect(selectedDigitOf({ kind: 'square', index: 0 }, cells)).toBe(7);
  });

  it('is undefined before anything is picked', () => {
    expect(selectedDigitOf(undefined, cells)).toBe(undefined);
  });

  it('is undefined for an empty square', () => {
    expect(selectedDigitOf({ kind: 'square', index: 1 }, cells)).toBe(
      undefined,
    );
  });

  it('is the picked digit, whatever is on the board', () => {
    expect(selectedDigitOf({ kind: 'digit', digit: 3 }, cells)).toBe(3);
  });
});
