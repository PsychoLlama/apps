import { growthAfterScroll, layoutList, type SelectGeometry } from '../layout';

/** Height of a row, and the padding at either end of the list. */
const ROW = 32;
const PADDING = 8;

interface Scene {
  /** How many options the list holds. */
  rows?: number;

  /** Which one lands on the trigger. */
  chosen?: number;

  room?: Partial<SelectGeometry['room']>;
  listWidth?: number;
}

/** A 100×32 trigger with plenty of room, unless a test takes it away. */
const layout = (scene: Scene = {}) => {
  const rows = scene.rows ?? 5;

  return layoutList({
    trigger: { width: 100, height: ROW, textX: 12 },
    list: {
      width: scene.listWidth ?? 80,
      height: rows * ROW + 2 * PADDING,
      padding: 2 * PADDING,
    },
    option: {
      middle: PADDING + ((scene.chosen ?? 0) + 0.5) * ROW,
      height: ROW,
      textX: 32,
    },
    room: { top: 1000, right: 1000, bottom: 1000, left: 1000, ...scene.room },
  });
};

/** Top edge of the list, from the trigger's top, whichever is pinned. */
const topOf = (result: ReturnType<typeof layout>) =>
  result.edge === 'top' ? result.inset : ROW - result.inset - result.height;

/** Where the chosen row's top lands, from the trigger's top. */
const rowOffset = (result: ReturnType<typeof layout>, chosen: number) =>
  topOf(result) + PADDING + chosen * ROW - result.scrollTop;

describe('layoutList', () => {
  // --- Horizontal ---

  it('puts the option text over the value text', () => {
    expect(layout().left).toBe(12 - 32);
  });

  it('reaches the far edge of the trigger', () => {
    const { left, minWidth } = layout();

    expect(left + minWidth).toBe(100);
  });

  it('stays inside the left and right edges', () => {
    expect(layout({ room: { left: 5 } }).left).toBe(-5);
    expect(layout({ listWidth: 200, room: { right: 10 } }).left).toBe(-90);
  });

  it('prefers the left edge when the list is too wide for both', () => {
    const { left } = layout({ listWidth: 500, room: { left: 5, right: 5 } });

    expect(left).toBe(-5);
  });

  // --- Vertical ---

  it.each([0, 2, 4])('lines option %i up with the trigger', (chosen) => {
    const result = layout({ chosen });

    expect(rowOffset(result, chosen)).toBe(0);
    expect(result.height).toBe(5 * ROW + 2 * PADDING);
    expect(result.scrollTop).toBe(0);
  });

  it('scrolls the option into line when there is no room above', () => {
    const result = layout({ rows: 50, chosen: 25, room: { top: 100 } });

    expect(result.scrollTop).toBeGreaterThan(0);
    expect(rowOffset(result, 25)).toBe(0);
    expect(topOf(result)).toBe(-100);
  });

  it('cuts the list off when there is no room below', () => {
    const result = layout({ rows: 50, chosen: 10, room: { bottom: 100 } });

    expect(result.scrollTop).toBe(0);
    expect(rowOffset(result, 10)).toBe(0);
    expect(topOf(result) + result.height).toBe(ROW + 100);
  });

  it('fills the room when the options run past both edges', () => {
    const result = layout({
      rows: 50,
      chosen: 25,
      room: { top: 200, bottom: 100 },
    });

    expect(result.height).toBe(200 + ROW + 100);
    expect(result.height).toBe(result.maxHeight);
    expect(rowOffset(result, 25)).toBe(0);
  });

  it('keeps five rows showing at the bottom edge', () => {
    const result = layout({ rows: 50, chosen: 0, room: { bottom: 0 } });

    expect(result.height).toBe(5 * ROW + 2 * PADDING);
    expect(topOf(result) + result.height).toBe(ROW);
    expect(result.scrollTop).toBe(0);
  });

  it('keeps five rows showing at the top edge', () => {
    const result = layout({ rows: 50, chosen: 49, room: { top: 0 } });

    expect(result.height).toBe(5 * ROW + 2 * PADDING);
    expect(topOf(result)).toBe(0);
    expect(result.scrollTop).toBe(45 * ROW);
  });

  it('shows all of a five-option list at an edge', () => {
    const result = layout({ rows: 5, chosen: 2, room: { bottom: 0 } });

    expect(result.height).toBe(5 * ROW + 2 * PADDING);
    expect(result.scrollTop).toBe(0);
  });

  it('gives up the five rows when the boundary is shorter', () => {
    const result = layout({ rows: 50, room: { top: 20, bottom: 20 } });

    expect(result.height).toBe(20 + ROW + 20);
    expect(topOf(result)).toBe(-20);
  });

  it('stays inside the boundary when the trigger has left it', () => {
    const result = layout({ rows: 50, chosen: 25, room: { top: -500 } });

    expect(topOf(result)).toBe(500);
    expect(result.scrollTop).toBe(PADDING + 25 * ROW);
  });

  it('pins the edge with no options hidden past the other', () => {
    expect(layout({ rows: 50, room: { bottom: 100 } }).edge).toBe('bottom');
    expect(layout({ rows: 50, chosen: 49, room: { top: 100 } }).edge).toBe(
      'top',
    );
  });
});

describe('growthAfterScroll', () => {
  it('has nothing to grow by as the list opens', () => {
    for (const chosen of [0, 1, 25, 48, 49]) {
      for (const bottom of [0, 100, 500]) {
        const opened = layout({ rows: 50, chosen, room: { top: 200, bottom } });
        const scroll = { ...opened, scrollHeight: 50 * ROW + 2 * PADDING };

        expect(growthAfterScroll(opened, scroll)).toBe(0);
      }
    }
  });

  it('grows by what was scrolled, whichever edge is pinned', () => {
    const list = { height: 200, scrollHeight: 1000 };
    const bottom = { edge: 'bottom', maxHeight: 500 } as const;
    const top = { edge: 'top', maxHeight: 500 } as const;

    expect(growthAfterScroll(bottom, { ...list, scrollTop: 30 })).toBe(30);
    expect(growthAfterScroll(top, { ...list, scrollTop: 770 })).toBe(30);
  });

  it('stops at the most the list may take, or needs', () => {
    const list = { height: 200, scrollTop: 400 };
    const pinned = { edge: 'bottom', maxHeight: 500 } as const;

    expect(growthAfterScroll(pinned, { ...list, scrollHeight: 1000 })).toBe(
      300,
    );
    expect(growthAfterScroll(pinned, { ...list, scrollHeight: 300 })).toBe(100);
  });

  it('ignores a bounce past the end', () => {
    const list = { height: 200, scrollHeight: 1000 };

    expect(
      growthAfterScroll(
        { edge: 'bottom', maxHeight: 500 },
        { ...list, scrollTop: -40 },
      ),
    ).toBe(0);
  });
});
