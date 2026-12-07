import type { QrGrid } from '../../../decoder-worker/rpc';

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
