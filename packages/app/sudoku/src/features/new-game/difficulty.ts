import type { Accessor } from 'solid-js';
import { reactive, seq, task } from '@lib/effects';
import {
  environment,
  getDefaultValue,
  updateConfig,
} from '@lib/runtime-config';
import { observeOption } from '@lib/runtime-config/effects';
import { lastDifficulty } from '../../config';
import { DIFFICULTIES, type Difficulty } from '../engine';

/** What's picked before anyone has picked. */
export const DEFAULT_DIFFICULTY = getDefaultValue(lastDifficulty);

/** The saved pick, or the default if this version doesn't know it. */
const resolveDifficulty = (saved: Difficulty): Difficulty =>
  DIFFICULTIES.find((known) => known === saved) ?? DEFAULT_DIFFICULTY;

/**
 * The difficulty picked, starting from the last visit's. Picks from any tab
 * land here, this one's included. Client-only.
 */
export const $difficulty = seq([
  task(() => observeOption(lastDifficulty)),
  task((saved: Accessor<Difficulty>) =>
    reactive(() => resolveDifficulty(saved())),
  ),
]);

/**
 * Pick a difficulty, and remember it for the next visit. The write echoes
 * back through the subscription `$difficulty` holds.
 */
export const $pickDifficulty = seq([
  task(
    () =>
      (difficulty: Difficulty): Promise<void> =>
        updateConfig(lastDifficulty, { [environment]: difficulty }),
  ),
]);
