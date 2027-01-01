/**
 * The inverse of `renderSvgFile`: reads the icon and its style back out
 * of an exported file.
 */

import { parseIconRef, type IconRef } from '../../catalog/icons';
import type { IconEditorShape, IconEditorStyle } from '../editor';
import { resolveStyleHydration } from '../share-link';
import { PALETTES } from './palette';
import { SHAPE_RX_RATIO } from './svg';

/** What an exported file says about the icon it holds. */
export interface ParsedSvgFile {
  /** The icon's place in the catalog. */
  icon: Pick<IconRef, 'pack' | 'name'>;

  /** The icon's style. Anything unrecognized falls back to its default. */
  style: IconEditorStyle;
}

const DUBLIN_CORE = 'http://purl.org/dc/elements/1.1/';

/** How far a corner radius may drift from a shape's and still match. */
const RATIO_TOLERANCE = 0.01;

const paletteOf = (doc: Document): string | undefined => {
  const fill = doc.querySelector('svg > g > rect')?.getAttribute('fill');

  return PALETTES.find((palette) => palette.bg === fill?.toLowerCase())?.name;
};

const shapeOf = (doc: Document, size: number): string | undefined => {
  const rx = doc.querySelector('clipPath > rect')?.getAttribute('rx');
  if (!rx) return undefined;

  const shapes = Object.keys(SHAPE_RX_RATIO) as IconEditorShape[];
  return shapes.find(
    (shape) =>
      Math.abs(SHAPE_RX_RATIO[shape] - Number(rx) / size) < RATIO_TOLERANCE,
  );
};

const paddingOf = (doc: Document, size: number): number | undefined => {
  const transform = doc
    .querySelector('svg > g > g')
    ?.getAttribute('transform')
    ?.match(/translate\(\s*([^\s,)]+)[\s,]+([^\s,)]+)\s*\)/);
  if (!transform) return undefined;

  // The glyph's longer side fills the padded box, so the smaller offset
  // is the padding. The other also centers the shorter side.
  const offset = Math.min(Number(transform[1]), Number(transform[2]));
  return Math.round((offset / size) * 100);
};

/**
 * Read an exported SVG. Returns `undefined` when the file doesn't name
 * an icon, meaning it came from somewhere else.
 */
export const parseSvgFile = (source: string): ParsedSvgFile | undefined => {
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml');

  const identifier = doc
    .getElementsByTagNameNS(DUBLIN_CORE, 'identifier')[0]
    ?.textContent?.trim();

  // Bare names are a legacy URL format. Files always carried the pack.
  if (!identifier?.includes(':')) return undefined;

  const icon = parseIconRef(identifier);
  if (!icon) return undefined;

  const viewBox = doc.documentElement.getAttribute('viewBox') ?? '';
  const size = Number(viewBox.trim().split(/[\s,]+/)[2]);

  return {
    icon,
    style: resolveStyleHydration({
      palette: paletteOf(doc),
      shape: shapeOf(doc, size),
      padding: paddingOf(doc, size),
    }),
  };
};
