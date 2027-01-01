import { style, styleVariants } from '@vanilla-extract/css';
import { fontFamily, neutral, radius, space, typeScale } from '@lib/design';

/** Running text. Breaks long URLs instead of overflowing. */
export const prose = style({
  overflowWrap: 'anywhere',
});

/** Headings sit closer to what they introduce than to what came before. */
export const heading = style({
  overflowWrap: 'anywhere',
  selectors: {
    '&:not(:first-child)': { marginBlockStart: space[4] },
  },
});

/** Content lined up by its HTML. */
export const aligned = styleVariants({
  left: { textAlign: 'left' },
  center: { textAlign: 'center' },
  right: { textAlign: 'right' },
});

const listBase = style({
  paddingInlineStart: space[5],
});

/** Lists, with the markers the reset takes away. */
export const list = styleVariants({
  bullet: [listBase, { listStyleType: 'disc' }],
  ordered: [listBase, { listStyleType: 'decimal' }],
});

/** A list item. Its type is the marker's, matched to the text beside it. */
export const item = style({
  fontFamily: fontFamily.body,
  fontSize: typeScale[3].fontSize,
  lineHeight: typeScale[3].bodyLineHeight,

  // Flex items have no marker, and lists don't count them. Doubled to win
  // over the primitive's own.
  selectors: {
    '&&': { display: 'list-item' },
  },
  '::marker': { color: neutral.solid[11] },
});

/** A list item whose checkbox sits where the marker would. */
export const task = style([
  item,
  {
    listStyleType: 'none',
    marginInlineStart: `calc(-1 * ${space[5]})`,
  },
]);

/** A code block. Long lines scroll within it. */
export const code = style({
  fontFamily: fontFamily.code,
  whiteSpace: 'pre',
  overflowX: 'auto',
  padding: space[4],
  borderRadius: radius[4],
  backgroundColor: neutral.alpha[3],
});

/** HTML source, shown as written. */
export const html = style({
  fontFamily: fontFamily.code,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
});
