import { defineCell, defineCommand } from '@lib/state';

/**
 * Which use of the icon the preview simulates, after the web manifest's
 * icon `purpose`: shown as-is, or cropped by a launcher's mask.
 */
export type PreviewPurpose = 'any' | 'maskable';

/** The use the preview simulates. Affects nothing that gets exported. */
export const $previewPurpose = defineCell<PreviewPurpose>(() => 'any');

/** The user switched what the preview simulates. */
export const $previewPurposeChanged = defineCommand(
  [$previewPurpose],
  ([, setPurpose]) =>
    (purpose: PreviewPurpose) => {
      setPurpose(purpose);
    },
);
