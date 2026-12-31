import { style } from '@vanilla-extract/css';
import { entrance, moderate } from '@lib/design';

/**
 * Keeps its place while there's nothing to resume, so the page doesn't
 * move once that's known. Can't be seen, pressed, or tabbed to until then.
 */
export const resume = style({
  visibility: 'hidden',
  opacity: 0,
});

/** There's a game to resume. */
export const resumable = style({
  visibility: 'visible',
  opacity: 1,
  transition: `opacity ${moderate[1]} ${entrance.productive}`,
});
