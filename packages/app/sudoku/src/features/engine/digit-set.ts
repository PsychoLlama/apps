/**
 * A set of small numbers packed into an integer, one bit each. Solving
 * goes through millions of these, and a `Set` is far too slow for it.
 */
export type DigitSet = number;

/** The digits 1 through 9. */
export const ALL_DIGITS: DigitSet = 0b11_1111_1110;

const SIZES = Uint8Array.from({ length: ALL_DIGITS + 2 }, (_item, set) => {
  let size = 0;
  for (let rest = set; rest !== 0; rest &= rest - 1) size += 1;
  return size;
});

/** The set holding just one digit. */
export const only = (digit: number): DigitSet => 1 << digit;

/** How many digits are in the set. */
export const sizeOf = (set: DigitSet): number => SIZES[set];

/** The smallest digit in the set. The set can't be empty. */
export const firstOf = (set: DigitSet): number => 31 - Math.clz32(set & -set);

/** The digits in the set, smallest first. */
export const digitsIn = (set: DigitSet): number[] => {
  const digits: number[] = [];
  for (let rest = set; rest !== 0; rest &= rest - 1) digits.push(firstOf(rest));
  return digits;
};
