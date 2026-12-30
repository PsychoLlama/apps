/** The most notes in the bottom row, and in the bottom two together. */
const BOTTOM = 2;
const BOTTOM_TWO = 6;

/**
 * Splits a square's notes into three rows, in order, shaped to fill a
 * circle: two, four, then two. Fills from the bottom, so a lone note sits
 * at the bottom. Eight is the most that fit.
 */
export const noteRowsOf = (
  notes: readonly number[],
): readonly (readonly number[])[] => {
  const sorted = notes.toSorted((left, right) => left - right);
  const middle = Math.max(0, sorted.length - BOTTOM_TWO);
  const bottom = Math.max(0, sorted.length - BOTTOM);

  return [
    sorted.slice(0, middle),
    sorted.slice(middle, bottom),
    sorted.slice(bottom),
  ];
};
