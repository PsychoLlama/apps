import { style } from '@vanilla-extract/css';

/**
 * Keeps the two cards compact. The tracks match the Theme section's
 * grid, and `auto-fill` leaves the unused ones empty where the default
 * would stretch two cards across the whole row.
 *
 * `&&` outranks the base rule, whose stylesheet may load later in prod.
 */
export const root = style({
  selectors: {
    '&&': { gridTemplateColumns: 'repeat(auto-fill, minmax(7.5rem, 1fr))' },
  },
});
