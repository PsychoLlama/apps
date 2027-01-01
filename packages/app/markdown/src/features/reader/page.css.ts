import { style } from '@vanilla-extract/css';
import { fontFamily } from '@lib/design';

/** Source text: monospace, keeping its line breaks. */
export const source = style({
  fontFamily: fontFamily.code,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
});
