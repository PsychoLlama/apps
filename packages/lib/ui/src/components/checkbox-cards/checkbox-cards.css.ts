/**
 * CheckboxCards styles.
 *
 * Ported from Radix UI Themes CheckboxCards. Each item is a `<label>`
 * styled as a card surface. Unlike RadioCards (which hides its input
 * and uses a checked outline as the only state cue), CheckboxCards
 * renders a visible `<Checkbox>` pinned to the right of the card —
 * matching the upstream design intent. The card itself paints a hover
 * border on `::after`; the checked indicator is the visible checkbox.
 *
 * Deviations from Radix:
 * - State driven by the native `:has(input:disabled)` /
 *   `:has(input:focus-visible)` predicates rather than `data-state`
 *   attributes — the input owns the truth, no JS-managed attrs.
 * - `color` accepts every semantic palette (accent / neutral / danger /
 *   warning / success). Drops the high-contrast variant (deferred).
 * - The focus-ring color tracks the active palette via `colorFocus`
 *   (same approach as `RadioCards` and `Checkbox`), where upstream
 *   uses a dedicated `--focus-8` palette that stays constant across
 *   colors. Intentional — keeps the cue cohesive with the card's
 *   `color` prop.
 * - Drops Radix's `pointer-events: none` on direct children. Our
 *   `user-select: none` on the label covers text selection during
 *   click; consumers with draggable inner content can opt out
 *   themselves.
 * - Skips upstream's `color-mix()` progressive enhancement on the
 *   surface and classic borders, per the design package's
 *   no-color-mix convention. We use the no-color-mix fallback values
 *   directly (e.g. `neutral.alpha[5]` for the surface border).
 * - Forces the inner Checkbox to the surface variant (matching upstream
 *   — the card already provides the surface, so a soft fill on the
 *   indicator would clash with the card).
 *
 * @see https://www.radix-ui.com/themes/docs/components/checkbox-cards
 * @see https://www.radix-ui.com/primitives/docs/components/checkbox
 */

import { createVar, style, styleVariants } from '@vanilla-extract/css';
import {
  accent,
  background,
  danger,
  fast,
  neutral,
  radius,
  type RadiusScale,
  space,
  type SpaceScale,
  standard,
  success,
  typeScale,
  type TypeScale,
  warning,
} from '@lib/design';
import { classicShadow } from '../_internal/cards.css';

export { root, columns, gap } from '../_internal/cards.css';

const itemPaddingX = createVar();
const itemPaddingY = createVar();
const itemPaddingRight = createVar();
const itemBorderRadius = createVar();
const colorFocus = createVar();

// --- Item (the styled `<label>`) ---

export const item = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: space[2],
  paddingBlock: itemPaddingY,
  paddingLeft: itemPaddingX,

  // Padding-right reserves space for the absolutely-positioned
  // checkbox so card content doesn't slide under it.
  paddingRight: itemPaddingRight,
  borderRadius: itemBorderRadius,

  // Clip overflowing content (images, long labels) to the card's
  // rounded corners so consumers don't have to wrap their content in
  // an `<Inset>` to keep things tidy. Matches upstream BaseCard.
  overflow: 'hidden',
  cursor: 'pointer',

  // Labels proxy clicks to their input — selecting label text would
  // defeat the affordance. `user-select: none` covers selection that
  // runs across the card.
  userSelect: 'none',

  selectors: {
    // `::after` is inset 1px from the item (matching upstream's
    // `inset: var(--base-card-border-width)` on BaseCard) so the
    // classic variant's first inner-shadow layer (`0 0 0 1px`) — which
    // draws *outside* `::after`'s box — lands at the item's edge
    // instead of past it. With `::after` flush at `inset: 0`, that
    // layer extended beyond the item and got clipped by
    // `overflow: hidden`, leaving the classic edge invisible. The
    // border-radius shrinks by 1px to keep the rounded corners
    // concentric with the item's. `transition: inherit` picks up the
    // classic variant's `box-shadow` transition for the inner stack.
    '&::after': {
      content: '""',
      position: 'absolute',
      inset: '1px',
      pointerEvents: 'none',
      borderRadius: `calc(${itemBorderRadius} - 1px)`,
      transition: 'inherit',
    },

    // Focus ring. Two stacked outlines — one on the item at offset
    // -1px and one on `::after` at the default offset 0. Item's edge
    // is at the outer boundary, ::after's edge is 1px inside; both
    // outlines extend outward from those edges and combine into a
    // single visible band hugging the item edge. Mirrors upstream's
    // pattern of declaring the outline on the item and re-declaring
    // (via `outline: inherit`) on `::after`.
    '&:where(:has(input:focus-visible))': {
      outline: `2px solid ${colorFocus}`,
      outlineOffset: '-1px',
    },
    '&:where(:has(input:focus-visible))::after': {
      outline: `2px solid ${colorFocus}`,
    },

    // Disabled. The neutral overlay on `background-image` washes out
    // the variant's surface fill so the card visibly recedes — matches
    // Radix's `--gray-a2` overlay.
    '&:where(:has(input:disabled))': {
      cursor: 'not-allowed',
      color: neutral.alpha[9],
      backgroundImage: `linear-gradient(${neutral.alpha[2]}, ${neutral.alpha[2]})`,
    },
    '&:where(:has(input:disabled))::selection': {
      backgroundColor: neutral.alpha[5],
    },
  },

  // Coarse-pointer press cue. The global `-webkit-tap-highlight-color:
  // transparent` (set in `@lib/design`'s root rule) suppresses iOS's
  // native gray flash on tap, so without an explicit overlay the card
  // would have no visible press feedback while held. Mirrors upstream's
  // `(pointer: coarse)` rule on CheckboxCards. Filtered against
  // `:focus-visible` so keyboard activation (Space) doesn't paint the
  // overlay, and against disabled so a no-op press doesn't either.
  '@media': {
    '(pointer: coarse)': {
      selectors: {
        '&:where(:active:not(:has(input:focus-visible)):not(:has(input:disabled)))':
          {
            backgroundImage: `linear-gradient(${neutral.alpha[4]}, ${neutral.alpha[4]})`,
          },
      },
    },
  },
});

// The visible checkbox pinned to the right edge of the card.
// `position: absolute` lifts it out of the flex layout so card content
// can grow independently; its right offset matches `itemPaddingX` so
// the gutter between checkbox and card edge equals the gutter between
// content and checkbox, keeping the layout symmetric.
//
// Suppresses the inner Checkbox's `:focus-visible::before` outline
// (defined in `checkbox.css.ts`). The card's `:has(input:focus-visible)`
// rule above paints the focus cue at the wrapper level — showing both
// produces a doubled ring, where upstream's BaseCheckbox has no
// focus rule of its own inside CheckboxCards.
//
// Both override rules the Checkbox sets at the same specificity, and a
// build splits the two stylesheets into chunks that load in either
// order. The compound `&&` wins whichever comes last.
export const checkbox = style({
  selectors: {
    '&&': {
      position: 'absolute',
      right: itemPaddingX,
    },
    '&&:where(:focus-visible)::before': {
      outline: 'none',
    },
  },
});

// --- Size ---
//
// Padding-y uses the same non-integer multipliers as upstream so the
// card heights land on the documented 40 / 48 / 64 px targets at the
// default scale. The right-side padding follows upstream's formula —
// `itemPaddingX * 2 + checkboxSize` — so the absolute checkbox sits
// with equal gutters on either side. Each size also assigns the
// matching typography step (the global `all: unset` reset on `<label>`
// strips inherited font metrics, so we re-apply them here).

interface SizeStyle {
  /** Padding token used on the inline (X) axis. */
  padX: SpaceScale;

  /**
   * Padding-y multiplier expression interpolated into a `calc()`. We
   * keep this as a string so it tracks upstream's exact math
   * (`space-3 / 1.2`, `space-4 * 0.875`, `space-5 / 1.2`).
   */
  padY: string;

  /**
   * Visible checkbox size for this card size. Matches the `Checkbox`
   * size variant we forward in the TSX — so right-side padding
   * reserves the right amount of space.
   */
  checkboxSize: string;

  /** Border-radius token. */
  rad: RadiusScale;

  /** Type scale step the card's text should render at. */
  font: TypeScale;
}

const sizeStyle = ({ padX, padY, checkboxSize, rad, font }: SizeStyle) => ({
  fontSize: typeScale[font].fontSize,
  lineHeight: typeScale[font].bodyLineHeight,
  letterSpacing: typeScale[font].letterSpacing,
  vars: {
    [itemPaddingX]: space[padX],
    [itemPaddingY]: padY,
    [itemPaddingRight]: `calc(${space[padX]} * 2 + ${checkboxSize})`,
    [itemBorderRadius]: radius[rad],
  },
});

export const size = styleVariants({
  1: sizeStyle({
    padX: 3,
    padY: `calc(${space[3]} / 1.2)`,
    checkboxSize: `calc(${space[4]} * 0.875)`,
    rad: 3,
    font: 2,
  }),
  2: sizeStyle({
    padX: 4,
    padY: `calc(${space[4]} * 0.875)`,
    checkboxSize: space[4],
    rad: 3,
    font: 2,
  }),
  3: sizeStyle({
    padX: 5,
    padY: `calc(${space[5]} / 1.2)`,
    checkboxSize: `calc(${space[4]} * 1.25)`,
    rad: 4,
    font: 3,
  }),
});

// --- Variant ---
//
// `surface` paints a flat 1px outline (rest) that thickens slightly on
// hover. `classic` animates the layered shadow stack defined above so
// the card lifts smoothly. The hover selector excludes disabled items
// only — there's no checked-state exclusion (unlike RadioCards) since
// the visible inner Checkbox carries the checked cue, not a card-level
// outline.

// Border alphas match upstream's no-color-mix fallback (`gray-a5` rest,
// `gray-a7` hover) — see `_internal/base-card.css` lines 67-70. With
// `color-mix()` upstream nudges these one alpha step heavier; we don't
// take the progressive enhancement so the values stay at 5 / 7.
//
// Non-inset (`spread` only). `::after` sits at `inset: 1px`, so the
// shadow's 1px layer extends outward from `::after`'s edge and lands
// at the item's edge — the visible 1px border. Inset shadows would
// draw the line 1px *inside* `::after` instead, leaving a visible
// gap between the painted line and the item's rounded corner.
const surfaceBorderShadow = `0 0 0 1px ${neutral.alpha[5]}`;
const surfaceBorderHoverShadow = `0 0 0 1px ${neutral.alpha[7]}`;
const idleStateSelector = '&:where(:not(:has(input:disabled)):hover)';

export const variant = styleVariants({
  surface: {
    backgroundColor: background.surface,
    selectors: {
      '&::after': { boxShadow: surfaceBorderShadow },
    },
    '@media': {
      '(hover: hover)': {
        selectors: {
          [`${idleStateSelector}::after`]: {
            boxShadow: surfaceBorderHoverShadow,
          },
        },
      },
    },
  },

  // Classic is the only variant that animates state changes — matches
  // upstream. The transition shorthand is interpolated as a string so
  // the `::after` rule's `transition: inherit` picks up the same
  // property + duration + timing-function in one go.
  //
  // Background stays at `--color-surface` (matches upstream classic),
  // not `panelSolid` — the classic look comes from the shadow stack,
  // not a heavier surface fill.
  classic: {
    backgroundColor: background.surface,
    boxShadow: classicShadow.rest.outer,
    transition: `box-shadow ${fast[2]} ${standard.productive}`,
    selectors: {
      '&::after': { boxShadow: classicShadow.rest.inner },
    },
    '@media': {
      '(hover: hover)': {
        selectors: {
          [idleStateSelector]: {
            transitionDuration: fast[1],
            boxShadow: classicShadow.hover.outer,
          },
          [`${idleStateSelector}::after`]: {
            boxShadow: classicShadow.hover.inner,
          },
        },
      },
    },
  },
});

// --- Color (drives the focus ring on the card wrapper) ---
//
// The visible checkbox owns its own indicator color via the inner
// `<Checkbox>` component — these vars only feed the card's focus
// outline so the cue tracks the active palette.

export const color = styleVariants({
  accent: { vars: { [colorFocus]: accent.solid[8] } },

  // Neutral cards fall back to accent for the focus outline so the
  // cue stays distinct against gray ink — same exception RadioCards
  // and Checkbox codify for their neutral palette.
  neutral: { vars: { [colorFocus]: accent.solid[8] } },
  danger: { vars: { [colorFocus]: danger.solid[8] } },
  warning: { vars: { [colorFocus]: warning.solid[8] } },
  success: { vars: { [colorFocus]: success.solid[8] } },
});
