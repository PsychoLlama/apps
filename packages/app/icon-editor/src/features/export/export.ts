import { seq, task, type ValueOf } from '@lib/effects';
import { createLogger } from '@lib/observability';
import { defineCommand, defineStore } from '@lib/state';
import type { IconRef } from '../catalog/icons';
import { renderIconSvg } from '../editor/canvas/svg';
import type { IconEditorState } from '../editor/editor';
import { downloadPng, downloadSvg } from './download';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/** File formats the editor exports. */
export type ExportFormat = 'svg' | 'png';

/** The export panel's choices. */
export interface ExportPanelState {
  /** Output format the user picked. */
  format: ExportFormat;

  /** Output size in pixels — only meaningful when `format === 'png'`. */
  size: number;
}

/** Default PNG size, in pixels. */
export const DEFAULT_EXPORT_SIZE = 512;

/** Smallest PNG size, in pixels. */
export const MIN_EXPORT_SIZE = 16;

/** Largest PNG size, in pixels. */
export const MAX_EXPORT_SIZE = 2048;

/**
 * The export panel's choices. Outlives the panel through
 * `$editorLifetime`, so the format and size survive the rail swapping
 * it out.
 */
export const $exportPanel = defineStore<ExportPanelState>(() => ({
  format: 'svg',
  size: DEFAULT_EXPORT_SIZE,
}));

/** The output format toggled between vector and raster. */
export const $formatChanged = defineCommand(
  [$exportPanel],
  ([, write]) =>
    (format: ExportFormat) => {
      write((panel) => {
        panel.format = format;
      });
    },
);

/** The target pixel size changed — from the input or a preset chip. */
export const $sizeChanged = defineCommand(
  [$exportPanel],
  ([, write]) =>
    (size: number) => {
      if (!Number.isFinite(size)) return;

      write((panel) => {
        panel.size = size;
      });
    },
);

// --- Derived ---

/** The PNG size to render, clamped to what the exporter supports. */
export const exportSizeOf = (panel: ExportPanelState): number =>
  Math.max(MIN_EXPORT_SIZE, Math.min(MAX_EXPORT_SIZE, Math.round(panel.size)));

/** The download's filename, e.g. `icon-mdi-home-512.png`. */
export const exportFilenameOf = (panel: ExportPanelState, icon: IconRef) => {
  const stem = `icon-${icon.pack}-${icon.name}`;

  return panel.format === 'svg'
    ? `${stem}.svg`
    : `${stem}-${exportSizeOf(panel)}.png`;
};

// --- Exporting ---

/** Canonical size for the SVG export — vector, so any value is fine. */
const SVG_EXPORT_SIZE = 512;

/**
 * Download the icon in the export panel's format: an SVG as-is, or a
 * PNG rasterized at the panel's size. Does nothing without an icon.
 */
export const $exportIcon = seq([
  $exportPanel,
  task(
    (panel: ValueOf<typeof $exportPanel>) =>
      async (state: IconEditorState): Promise<void> => {
        const icon = state.icon;
        if (!icon) return;

        const filename = exportFilenameOf(panel, icon);

        if (panel.format === 'svg') {
          downloadSvg(
            renderIconSvg(state, { size: SVG_EXPORT_SIZE, metadata: true }),
            filename,
          );
        } else {
          // Render the SVG at the target pixel size so the rasterized
          // intermediate matches the canvas 1:1 — no resample step, no
          // soft-from-upscale artifacts.
          const size = exportSizeOf(panel);
          await downloadPng(renderIconSvg(state, { size }), size, filename);
        }

        logger.info('Exported an icon.', {
          pack: icon.pack,
          name: icon.name,
          format: panel.format,
        });
      },
  ),
]);
