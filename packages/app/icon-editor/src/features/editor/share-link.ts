/**
 * The editor as a shareable URL, both ways. Reading one is pure and
 * total: anything unparseable falls back to a canonical default rather
 * than reaching state, so a commit can apply the result verbatim.
 */

import { encodeIconRef } from '../catalog/icons';
import { PALETTES, type PaletteName } from './canvas/palette';
import {
  DEFAULT_ICON_EDITOR_STATE,
  type IconEditorShape,
  type IconEditorState,
  type IconEditorStyle,
  type LoadingState,
} from './editor';

/** Raw, unvalidated style fields as they arrive from search params. */
export interface IconEditorStyleHydration {
  /** Palette name from the curated set. */
  palette?: string;

  /** Shape mask. */
  shape?: string;

  /** Padding percent (`0`–`40`). */
  padding?: number;
}

const SHAPES: ReadonlyArray<IconEditorShape> = [
  'square',
  'rounded',
  'squircle',
  'circle',
];

const PALETTE_NAMES = new Set<string>(PALETTES.map((entry) => entry.name));

const isPaletteName = (value: string): value is PaletteName =>
  PALETTE_NAMES.has(value);

const isShape = (value: string): value is IconEditorShape =>
  (SHAPES as ReadonlyArray<string>).includes(value);

const clampPadding = (value: number): number =>
  Math.max(0, Math.min(40, Math.floor(value)));

/**
 * Resolve a hydrate input into a complete style snapshot. Missing or
 * unparseable fields fall back to {@link DEFAULT_ICON_EDITOR_STATE} —
 * the URL is the source of truth, so a clean `/icon-editor` link must
 * render the canonical defaults regardless of what the editor was
 * holding a moment earlier.
 */
export const resolveStyleHydration = (
  input: IconEditorStyleHydration,
): IconEditorStyle => {
  const palette =
    input.palette && isPaletteName(input.palette) ? input.palette : undefined;
  const shape = input.shape && isShape(input.shape) ? input.shape : undefined;
  const padding =
    input.padding !== undefined && Number.isFinite(input.padding)
      ? clampPadding(input.padding)
      : undefined;
  return {
    palette: palette ?? DEFAULT_ICON_EDITOR_STATE.palette,
    shape: shape ?? DEFAULT_ICON_EDITOR_STATE.shape,
    padding: padding ?? DEFAULT_ICON_EDITOR_STATE.padding,
  };
};

/**
 * The editor state as shareable search params. `null` deletes a key —
 * values at their default stay out of the URL so a resting link is
 * clean. An omitted key preserves whatever the URL already holds, which
 * is how the `icon` param survives while a resolution is in flight.
 */
// A type alias, not an interface, so it fits the router's index signature.
export type ShareParams = {
  /** Encoded `pack:name`. Absent — not `null` — while a resolve is pending. */
  icon?: string | null;

  /** Palette name. */
  palette: string | null;

  /** Shape mask. */
  shape: string | null;

  /** Padding percent. */
  pad: string | null;
};

const orNull = (value: string): string | null => (value === '' ? null : value);

/** Search params mirroring the current editor state. */
export const shareParamsOf = (
  editor: IconEditorState,
  load: LoadingState,
): ShareParams => {
  const params: ShareParams = {
    palette:
      editor.palette === DEFAULT_ICON_EDITOR_STATE.palette
        ? null
        : editor.palette,
    shape:
      editor.shape === DEFAULT_ICON_EDITOR_STATE.shape ? null : editor.shape,
    pad:
      editor.padding === DEFAULT_ICON_EDITOR_STATE.padding
        ? null
        : String(editor.padding),
  };

  // A user pick zeroes `pending` immediately, so their choice mirrors
  // right away even if a stale fetch is still in flight.
  if (load.pending === 0) params.icon = orNull(encodeIconRef(editor.icon));

  return params;
};
