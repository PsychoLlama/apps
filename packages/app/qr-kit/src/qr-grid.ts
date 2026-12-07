/**
 * A generated QR code, as the grid of modules the worker hands back, and
 * the SVG path that draws it.
 */

/**
 * A QR code's modules. Plain data, so it crosses the worker boundary,
 * where the wasm handle it's read from can't.
 */
export interface QrGrid {
  /** Modules per side, quiet zone included. The grid is `size × size`. */
  size: number;

  /** Row-major grid, one byte per module: 1 = dark, 0 = light. */
  modules: Uint8Array;
}

/**
 * The SVG path data covering a grid's dark modules, in a coordinate
 * space of one unit per module. Each horizontal run of dark modules is
 * one rectangle, which keeps the path a fraction of the size of one
 * rectangle per module.
 */
export const gridPath = ({ size, modules }: QrGrid): string => {
  const runs: string[] = [];

  for (let row = 0; row < size; row += 1) {
    let column = 0;

    while (column < size) {
      if (!modules[row * size + column]) {
        column += 1;
        continue;
      }

      const start = column;
      while (column < size && modules[row * size + column]) column += 1;

      const length = column - start;
      runs.push(`M${start} ${row}h${length}v1h-${length}z`);
    }
  }

  return runs.join('');
};
