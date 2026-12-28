/**
 * Where an open list sits over its trigger. Pure geometry: numbers in,
 * numbers out, so the hard part of the component tests without a page.
 *
 * Horizontal coordinates run from the trigger's left edge and vertical
 * ones from its top, in px.
 */

/** Fewest rows worth showing when the list has more to offer. */
const MIN_ROWS = 5;

/** How far the trigger is from each edge the list may not cross. */
export interface SelectRoom {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** What {@link layoutList} works from. */
export interface SelectGeometry {
  trigger: {
    width: number;
    height: number;

    /** Left edge of the value's text. */
    textX: number;
  };

  /** The list at its natural size, unscrolled. */
  list: {
    width: number;
    height: number;

    /** Padding above and below the options, combined. */
    padding: number;
  };

  /** The option that lands on the trigger, measured inside the list. */
  option: {
    /** Distance from the list's top edge to the option's middle. */
    middle: number;
    height: number;

    /** Left edge of the option's text. */
    textX: number;
  };

  room: SelectRoom;
}

/** Where the list goes. */
export interface SelectLayout {
  /** Left edge of the list. */
  left: number;

  /** Width that reaches the trigger's far edge. */
  minWidth: number;

  /**
   * The edge that stays put. It's the one with no options hidden past
   * the other, so a list that gets taller only ever changes its height.
   */
  edge: 'top' | 'bottom';

  /** Distance from the trigger's matching edge to {@link edge}, inward. */
  inset: number;

  height: number;

  /** Tallest the list may get. */
  maxHeight: number;

  /** Scroll offset that brings the option onto the trigger. */
  scrollTop: number;
}

/** Clamp, preferring `min` when the bounds cross. */
const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, max));

/**
 * Lay the list over its trigger so the option's text covers the
 * value's. The list takes the room it needs above and below, and scrolls
 * once it runs out. Near an edge, showing {@link MIN_ROWS} rows wins over
 * lining up.
 */
export const layoutList = (geometry: SelectGeometry): SelectLayout => {
  const { trigger, list, option, room } = geometry;

  // --- Horizontal ---

  const aligned = trigger.textX - option.textX;
  const minWidth = trigger.width - aligned;
  const width = Math.max(minWidth, list.width);
  const left = clamp(aligned, -room.left, trigger.width + room.right - width);

  // --- Vertical ---

  // A boundary shorter than one row can't hold the list. Overflow it
  // rather than collapse.
  const maxHeight = Math.max(
    room.top + trigger.height + room.bottom,
    option.height,
  );

  // Where the option's middle should land, measured from the boundary's
  // top edge. Held in far enough that the whole row shows, even when the
  // trigger itself is partly out of view.
  const line = clamp(
    room.top + trigger.height / 2,
    option.height / 2,
    maxHeight - option.height / 2,
  );

  const above = Math.min(option.middle, line);
  const below = Math.min(list.height - option.middle, maxHeight - line);
  const minHeight = Math.min(
    MIN_ROWS * option.height + list.padding,
    list.height,
    maxHeight,
  );
  const height = Math.max(above + below, minHeight);

  // Both clamps only bite when the minimum height made the list taller
  // than lining up called for.
  const top = clamp(line - above, 0, maxHeight - height);
  const scrollTop = clamp(option.middle - above, 0, list.height - height);

  const edge = scrollTop > 0 ? 'top' : 'bottom';
  const topInset = top - room.top;

  return {
    left,
    minWidth,
    edge,
    inset: edge === 'top' ? topInset : trigger.height - topInset - height,
    height,
    maxHeight,
    scrollTop,
  };
};

/** How far an open list has scrolled. */
export interface SelectScroll {
  /** Height of the list as it stands. */
  height: number;

  /** Height of everything in it. */
  scrollHeight: number;

  scrollTop: number;
}

/**
 * How much taller the list should get after a scroll.
 *
 * A list short of full height opens with one end of its options in
 * view. Whatever scrolling hides past that end, growing brings back.
 */
export const growthAfterScroll = (
  { edge, maxHeight }: Pick<SelectLayout, 'edge' | 'maxHeight'>,
  { height, scrollHeight, scrollTop }: SelectScroll,
): number => {
  // Safari scrolls past the ends as it bounces.
  const above = Math.max(scrollTop, 0);
  const hidden = edge === 'top' ? scrollHeight - height - above : above;

  // The browser rounds `scrollHeight`, so less than a pixel is noise.
  if (hidden < 1) return 0;

  return clamp(hidden, 0, Math.min(maxHeight, scrollHeight) - height);
};
