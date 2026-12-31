import {
  createVar,
  fallbackVar,
  keyframes,
  style,
  styleVariants,
} from '@vanilla-extract/css';
import {
  accent,
  breakpoint,
  danger,
  fontWeight,
  neutral,
  radius,
  slow,
  space,
  standard,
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
        backgroundColor: accent.solid[8],
      },

    '&:focus-visible': {
      outline: `2px solid ${accent.solid[8]}`,
      outlineOffset: '-2px',
    },
  },
});

/** How slowly the left line glows. A multiple of the slowest duration. */
export const leftPace = createVar();

/** How long before the left line first glows, in the same unit. */
export const leftWait = createVar();

/** As `leftPace`, for the line above. */
export const topPace = createVar();

/** As `leftWait`, for the line above. */
export const topWait = createVar();

// Starts from the line's own color.
const glow = keyframes({
  to: {
    backgroundColor: accent.solid[9],
    boxShadow: `0 0 ${space[2]} ${accent.solid[9]}`,
  },
});

const glowAt = (pace: string, wait: string) => ({
  animationName: glow,
  animationDuration: `calc(${slow[2]} * ${fallbackVar(pace, '3')})`,
  animationDelay: `calc(${slow[2]} * ${fallbackVar(wait, '0')})`,
  animationTimingFunction: standard.expressive,
  animationIterationCount: 'infinite',
  animationDirection: 'alternate',
});

/**
 * Glows the short lines on and off, each in its own time. The lines
 * between boxes are lit already, and stay as they are. Reduced motion
 * leaves them all still.
 */
export const glowing = style({
  selectors: {
    '&:not(:nth-child(3n + 1))::before': glowAt(leftPace, leftWait),
    '&:nth-child(n + 10):not(:nth-child(n + 28):nth-child(-n + 36)):not(:nth-child(n + 55):nth-child(-n + 63))::after':
      glowAt(topPace, topWait),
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

const flaggedDisc = {
  color: danger.solid[11],
  backgroundColor: danger.solid[5],
};

/** Marked as wrong. Red, whatever else the square would be. */
export const flagged = styleVariants({
  none: flaggedDisc,
  match: flaggedDisc,
  selected: { color: danger.contrast, backgroundColor: danger.solid[9] },
});

/** Penciled candidates, in three rows that follow the circle's shape. */
export const notes = style({
  display: 'grid',
  gridTemplateRows: 'repeat(3, minmax(0, 1fr))',
  width: '100%',
  height: '90%',
  color: text.lowContrast,
  selectors: {
    [`${highlight.match} &, ${highlight.selected} &`]: { color: 'inherit' },
  },

  // The smallest step doesn't fit four to a row in a phone's squares.
  fontSize: `calc(${typeScale[1].fontSize} * 0.75)`,
  lineHeight: typeScale[1].bodyLineHeight,
  '@media': {
    [breakpoint.sm]: { fontSize: typeScale[1].fontSize },
  },
});

/** One row of notes. Keeps its place when empty. */
export const noteRow = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: `calc(${space[1]} / 2)`,
  minHeight: 0,
});
