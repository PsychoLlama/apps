import { space } from '@lib/design';

/** The space beside the notch and the home indicator. */
export const SAFE_AREAS =
  '(env(safe-area-inset-top) + env(safe-area-inset-bottom))';

/**
 * How big a key on the keypad is. Between 3rem and 4rem: as big as fits
 * five across, without taking height from the board. The 18rem is the
 * height of everything but the board when keys are at their smallest.
 *
 * For use under `game`, whose width is the board's.
 */
export const KEY_SIZE = `clamp(${space[8]}, min((100cqw - 2 * ${space[4]} - 4 * ${space[2]}) / 5, ${space[8]} + (100dvh - 100cqw - ${space[9]} * 4.5 - ${SAFE_AREAS}) / 2), ${space[9]})`;
