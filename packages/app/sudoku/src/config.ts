import { defineConfig } from '@lib/runtime-config';
import type { Difficulty } from './features/engine';

/** The difficulty last picked, remembered for the next visit. */
export const lastDifficulty = defineConfig<Difficulty>(
  '@app/sudoku:difficulty',
  {
    development: 'easy',
    staging: 'easy',
    production: 'easy',
  },
);
