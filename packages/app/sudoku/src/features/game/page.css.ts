import { style } from '@vanilla-extract/css';
import { space } from '@lib/design';
import { inset } from '@kit/shell/frame.css';

const SAFE_TOP = 'env(safe-area-inset-top)';
const SAFE_BOTTOM = 'env(safe-area-inset-bottom)';

/**
 * The board over its keypad, in the middle of the window. As wide as
 * leaves room for the keypad under a square board, so a short window
 * shrinks the board before it scrolls.
 */
export const game = style({
  // Reaches into the page's inset, since a phone's squares need the room.
  width: `calc(100% + 2 * (${inset} - ${space[2]}))`,

  // 17rem to 32rem. The 20rem is the height of everything but the board,
  // before the safe areas.
  maxWidth: `clamp(${space[9]} * 4.25, 100dvh - ${space[9]} * 5 - ${SAFE_TOP} - ${SAFE_BOTTOM}, ${space[9]} * 8)`,

  // Not `auto` on the sides, which wouldn't center what overflows.
  alignSelf: 'center',
  marginBlock: 'auto',
  gap: space[5],

  // Keeps the toolbar clear of the home indicator. The header has the top.
  paddingBottom: SAFE_BOTTOM,
});
