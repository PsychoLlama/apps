import { style } from '@vanilla-extract/css';

/**
 * Holds one width whichever theme is chosen, and while the preference
 * loads. Starts at the edge like the other pickers on the page.
 */
export const picker = style({
  alignSelf: 'flex-start',
  width: '12rem',
});
