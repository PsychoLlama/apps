import { style, styleVariants } from '@vanilla-extract/css';
import {
  accent,
  breakpoint,
  fontWeight,
  neutral,
  radius,
  space,
  text,
  typeScale,
} from '@lib/design';

/**
 * One square. Draws the line on its left and the line above it, by its
 * place among the 81: short ticks between squares, and unbroken lines
 * between boxes. The board's outer edge stays open.
 */
export const cell = style({
  position: 'relative',
  display: 'flex',
  minWidth: 0,
  minHeight: 0,
  cursor: 'pointer',
  userSelect: 'none',
  borderRadius: radius.full,
  selectors: {
    '&::before, &::after': {
      position: 'absolute',
      backgroundColor: neutral.solid[6],
      pointerEvents: 'none',
    },

    // The line on the left.
    '&:not(:nth-child(9n + 1))::before': {
      content: '""',
      insetBlock: '20%',
      left: 0,
      width: '1px',
    },
    '&:nth-child(9n + 4)::before, &:nth-child(9n + 7)::before': {
      insetBlock: 0,
      left: '-1px',
      width: '2px',
      backgroundColor: accent.solid[8],
    },

    // The line above.
    '&:nth-child(n + 10)::after': {
      content: '""',
      insetInline: '20%',
      top: 0,
      height: '1px',
    },
    '&:nth-child(n + 28):nth-child(-n + 36)::after, &:nth-child(n + 55):nth-child(-n + 63)::after':
      {
        insetInline: 0,
        top: '-1px',
        height: '2px',
        backgroundColor: accent.solid[8],
      },

    '&:focus-visible': {
      outline: `2px solid ${accent.solid[8]}`,
      outlineOffset: '-2px',
    },
  },
});

/** The circle a digit sits in, clear of the lines. */
export const disc = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: '1 1 0',
  minWidth: 0,
  margin: `calc(${space[1]} * 0.75)`,
  borderRadius: radius.full,
  fontSize: typeScale[5].fontSize,
  lineHeight: typeScale[5].headingLineHeight,
  '@media': {
    [breakpoint.sm]: {
      margin: space[1],
      fontSize: typeScale[6].fontSize,
      lineHeight: typeScale[6].headingLineHeight,
    },
  },
});

/** Where the digit came from. */
export const digit = styleVariants({
  /** Part of the puzzle. Filled in, so it reads as fixed. */
  given: { color: neutral.solid[11], backgroundColor: neutral.solid[5] },

  /** The player's own. Bare and bright, so it stands out. */
  entered: { color: text.highContrast, fontWeight: fontWeight.medium },
});

/** Fills the same circle whether or not the digit was given. */
export const highlight = styleVariants({
  none: {},

  /** Holds the selected digit. */
  match: { color: accent.solid[11], backgroundColor: accent.solid[5] },

  /** The square itself is selected. */
  selected: { color: accent.contrast, backgroundColor: accent.solid[9] },
});

/** Penciled candidates, each in its own ninth of the square. */
export const notes = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gridTemplateRows: 'repeat(3, minmax(0, 1fr))',
  placeItems: 'center',

  // The largest square that fits in the circle, so no corner spills out.
  width: '71%',
  height: '71%',
  color: text.lowContrast,
  selectors: { [`${highlight.selected} &`]: { color: 'inherit' } },

  // The smallest step doesn't fit three to a side in a phone's squares.
  fontSize: `calc(${typeScale[1].fontSize} * 0.75)`,
  lineHeight: typeScale[1].bodyLineHeight,
  '@media': {
    [breakpoint.sm]: { fontSize: typeScale[1].fontSize },
  },
});

/** Puts a candidate where its digit goes, so gaps stay open. */
export const note = styleVariants(
  { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 8 },
  (place) => ({
    gridColumn: (place % 3) + 1,
    gridRow: Math.floor(place / 3) + 1,
  }),
);
