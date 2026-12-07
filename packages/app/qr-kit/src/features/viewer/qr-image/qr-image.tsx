import { type Component } from 'solid-js';
import type { QrGrid } from '../../../decoder-worker/rpc';
import { gridPath } from './grid-path';
import * as css from './qr-image.css';

interface QrImageProps {
  /** The code to draw. */
  code: QrGrid;
}

/**
 * A QR code drawn as an SVG, one unit per module. The grid brings its
 * own quiet zone, so the picture needs no padding to scan.
 */
export const QrImage: Component<QrImageProps> = (props) => (
  <svg
    class={css.image}
    viewBox={`0 0 ${props.code.size} ${props.code.size}`}
    // Keeps module edges sharp at sizes that aren't a whole multiple.
    shape-rendering="crispEdges"
    role="img"
    aria-label="QR code"
    data-testid="qr-image"
  >
    <path d={gridPath(props.code)} />
  </svg>
);
