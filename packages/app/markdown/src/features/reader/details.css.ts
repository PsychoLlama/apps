import { style } from '@vanilla-extract/css';
import { accent, fast, radius, space, standard } from '@lib/design';

/** A section. The chevron reads whether it's open. */
export const details = style({});

/** The line that opens and closes the section. */
export const summary = style({
  cursor: 'pointer',
  ':focus-visible': {
    borderRadius: radius[1],
    outline: `2px solid ${accent.solid[8]}`,
  },
});

export const chevron = style({
  flexShrink: 0,
  width: space[4],
  height: space[5],
  transitionProperty: 'transform',
  transitionDuration: fast[2],
  transitionTimingFunction: standard.productive,
  selectors: {
    [`${details}[open] > ${summary} > &`]: { transform: 'rotate(90deg)' },
  },
});

/** What's inside, lined up with the summary's text. */
export const content = style({
  paddingBlockStart: space[3],
  paddingInlineStart: `calc(${space[4]} + ${space[1]})`,
});
