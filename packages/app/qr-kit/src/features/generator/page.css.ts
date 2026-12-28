import { style } from '@vanilla-extract/css';
import { breakpoint, space } from '@lib/design';

/**
 * The form's fields. One column on a phone, two with room, so a long
 * form such as a contact's doesn't run off the screen.
 */
export const fields = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: space[4],
  '@media': {
    [breakpoint.sm]: {
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    },
  },
});

/**
 * A field that takes the whole row: one with room to write in, or one
 * that would look stranded in half of it. A form's only field does too.
 */
export const wide = style({
  gridColumn: '1 / -1',
});

/**
 * Holds the submit button. It spans the form on a phone, where a full
 * row is the easier target, and hugs its label with more room.
 */
export const submit = style({
  alignItems: 'stretch',
  '@media': {
    [breakpoint.sm]: { alignItems: 'flex-start' },
  },
});
