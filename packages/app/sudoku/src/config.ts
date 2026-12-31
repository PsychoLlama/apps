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

/** Whether selecting a digit highlights every copy of it on the board. */
export const matchingDigits = defineConfig('@app/sudoku:matching-digits', {
  development: { enabled: true },
  staging: { enabled: true },
  production: { enabled: true },
});

/** Whether the keypad counts how many of each digit are left. */
export const remainingCounts = defineConfig('@app/sudoku:remaining-counts', {
  development: { enabled: true },
  staging: { enabled: true },
  production: { enabled: true },
});

/** Whether placing a digit clears it from the notes it rules out. */
export const noteCleanup = defineConfig('@app/sudoku:note-cleanup', {
  development: { enabled: true },
  staging: { enabled: true },
  production: { enabled: true },
});
