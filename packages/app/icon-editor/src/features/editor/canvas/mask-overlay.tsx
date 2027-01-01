import * as css from './mask-overlay.css';

/**
 * Lays a launcher's mask over the preview. Fades what a circular mask
 * crops, the tightest in common use, and outlines the safe zone: the
 * centered circle, 80% of the icon's width, that no mask may crop.
 */
export const MaskOverlay = () => (
  <svg
    class={css.overlay}
    viewBox="0 0 100 100"
    aria-hidden="true"
    data-testid="mask-overlay"
  >
    <path
      class={css.cropped}
      fill-rule="evenodd"
      d="M-.5-.5H100.5V100.5H-.5ZM50 0A50 50 0 0 0 50 100A50 50 0 0 0 50 0Z"
    />
    <circle class={css.safeZone} cx="50" cy="50" r="40" />
    <circle class={css.safeZoneDashes} cx="50" cy="50" r="40" />
  </svg>
);
