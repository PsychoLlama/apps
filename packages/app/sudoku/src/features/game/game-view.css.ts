import { style } from '@vanilla-extract/css';
import { breakpoint, space } from '@lib/design';
import { inset } from '@kit/shell/frame.css';
import { SAFE_AREAS } from './key-size';

/** As wide as leaves this much height for everything but the board. */
const widthLeaving = (height: string) =>
  `clamp(${space[9]} * 4.25, 100dvh - ${height} - ${SAFE_AREAS}, ${space[9]} * 8)`;

/**
 * The board over its keypad, above the toolbar. As wide as leaves room for
 * the keypad under a square board, so a short window shrinks the board
 * before it scrolls. Spare height is shared out evenly: over the board, and
 * on either side of the keypad.
 */
export const game = style({
  // Lets the keypad size itself by the board's width.
  containerType: 'inline-size',

  // Reaches into the page's inset, since a phone's squares need the room.
  width: `calc(100% + 2 * (${inset} - ${space[2]}))`,

  // 17rem to 32rem, over the smallest keys.
  maxWidth: widthLeaving(`${space[9]} * 4.5`),

  // Not `auto` on the sides, which wouldn't center what overflows.
  alignSelf: 'center',
  flexGrow: 1,
  gap: space[5],
  '@media': {
    // Bigger screens have the room for the biggest keys.
    [breakpoint.sm]: { maxWidth: widthLeaving(`${space[9]} * 5`) },
  },
});

/**
 * What's under the board: the keypad, or what replaces it. Midway between
 * the board and the toolbar.
 */
export const controls = style({
  alignSelf: 'center',
  width: '100%',

  // 25rem. Keys would drift apart on a big board.
  maxWidth: `calc(${space[9]} * 6.25)`,
  marginBlock: 'auto',

  // Gives way on the narrowest boards, where the keys need the room.
  paddingInline: `clamp(${space[2]}, (100cqw - ${space[9]} * 4.25) / 2, ${space[4]})`,
});
