import { defineCell, defineCommand } from '@lib/state';
import type { Difficulty } from '../engine';

/** How hard the next puzzle will be. Isn't kept past the page yet. */
export const $difficulty = defineCell<Difficulty>(() => 'easy');

/** The player picked how hard the next puzzle should be. */
export const $difficultyPicked = defineCommand(
  [$difficulty],
  ([, write]) =>
    (difficulty: Difficulty) => {
      write(difficulty);
    },
);
