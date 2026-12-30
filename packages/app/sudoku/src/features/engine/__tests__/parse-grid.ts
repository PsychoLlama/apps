import type { Grid } from '../grid';

/** Read a grid from 81 digits, with `0` or `.` for empty squares. */
export const parseGrid = (text: string): Grid =>
  Array.from(text.replaceAll(/\s/g, ''), (character) =>
    character === '.' ? 0 : Number(character),
  );
