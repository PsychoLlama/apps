/**
 * Geometry tests for the floating-ui primitive.
 *
 * Placement is CSS keyed off `data-side`/`data-align` and inline offset
 * vars, or measured coordinates once a tether lands, so the real browser
 * is the only place the resulting pixel positions can be asserted —
 * JSDOM doesn't run layout.
 *
 * Every edge-mode case runs in both modes. The point of the tether is
 * that, given room, it paints the same pixels the CSS does; these tests
 * are that claim. They run under both root displays as well: an inline
 * root renders every part as a `<span>`, and has to land the same
 * pixels a block one does.
 */

import { createSignal } from 'solid-js';
import { type Middleware } from '@floating-ui/dom';
import { render, waitFor, within } from '@solidjs/testing-library';
import { radius } from '@lib/design';
import {
  FloatingBody,
  FloatingRoot,
  FloatingWindow,
  type FloatingRootDisplay,
  type FloatingTether,
  type FloatingWindowProps,
} from '..';
import * as fixture from './floating-ui.test.browser.css';

type Mode = 'css' | 'tether';

const TETHER_BY_MODE: Record<Mode, FloatingTether | undefined> = {
  css: undefined,
  tether: { middleware: [] },
};

/** A placement mode under a root display. */
interface Layout {
  mode: Mode;
  display: FloatingRootDisplay;
}

/**
 * Both placement modes under both root displays, for `describe.each`
 * over the cases they must all agree on.
 */
const LAYOUTS: Layout[] = (['css', 'tether'] as const).flatMap((mode) =>
  (['block', 'inline'] as const).map((display) => ({ mode, display })),
);

/** Wait for the first measurement to land on a tethered window. */
const settled = async (window: Element) => {
  await waitFor(() => {
    expect(window.hasAttribute('data-tethered')).toBe(true);
  });
};

/**
 * Render a window bound to a fixed 100×100 anchor on a quiet stage, in
 * the given layout, and measure both once placement has settled.
 */
const renderFloating = async (
  { mode, display }: Layout,
  props: Omit<FloatingWindowProps, 'children' | 'tether' | 'testId'> = {},
) => {
  const { container } = render(() => (
    <div class={fixture.stage}>
      <FloatingRoot display={display} class={fixture.anchorBox} testId="anchor">
        <FloatingWindow
          testId="window"
          tether={TETHER_BY_MODE[mode]}
          {...props}
        >
          <FloatingBody testId="surface" class={fixture.surface}>
            content
          </FloatingBody>
        </FloatingWindow>
      </FloatingRoot>
    </div>
  ));

  const window = within(container).getByTestId('window');
  if (mode === 'tether') await settled(window);

  const anchorRect = within(container)
    .getByTestId('anchor')
    .getBoundingClientRect();
  const floatingRect = window.getBoundingClientRect();
  const arrowRect = within(container)
    .queryByTestId('window-arrow')
    ?.getBoundingClientRect();

  return { container, window, anchorRect, floatingRect, arrowRect };
};

describe('FloatingWindow geometry', () => {
  it('positions against the root, not the bordered element inside it', () => {
    // The root is what keeps the box the window resolves against and the
    // anchor's outer edge as one rectangle: it carries no border of its
    // own, so an anchored element's border stays inside both. Bind to the
    // wrong one and the window sits a border-width off.
    const { container } = render(() => (
      <div class={fixture.stage}>
        <FloatingRoot display="block" testId="anchor">
          <div class={fixture.borderedAnchorBox} />
          <FloatingWindow testId="window" side="bottom" align="start">
            <FloatingBody testId="surface" class={fixture.surface}>
              content
            </FloatingBody>
          </FloatingWindow>
        </FloatingRoot>
      </div>
    ));

    const anchorRect = within(container)
      .getByTestId('anchor')
      .getBoundingClientRect();
    const floatingRect = container
      .querySelector('[data-side]')!
      .getBoundingClientRect();

    // The anchored element's border stays inside the box the root names.
    expect(anchorRect.width).toBeCloseTo(100);
    expect(floatingRect.top).toBeCloseTo(anchorRect.bottom);
    expect(floatingRect.left).toBeCloseTo(anchorRect.left);
  });

  describe.each(LAYOUTS)('in $mode mode, $display', (layout) => {
    it('rests fully outside the bound edge', async () => {
      const bottom = await renderFloating(layout, { side: 'bottom' });
      expect(bottom.floatingRect.top).toBeCloseTo(bottom.anchorRect.bottom);

      const top = await renderFloating(layout, { side: 'top' });
      expect(top.floatingRect.bottom).toBeCloseTo(top.anchorRect.top);

      const left = await renderFloating(layout, { side: 'left' });
      expect(left.floatingRect.right).toBeCloseTo(left.anchorRect.left);

      const right = await renderFloating(layout, { side: 'right' });
      expect(right.floatingRect.left).toBeCloseTo(right.anchorRect.right);
    });

    it('aligns along the bound edge', async () => {
      const start = await renderFloating(layout, {
        side: 'bottom',
        align: 'start',
      });
      expect(start.floatingRect.left).toBeCloseTo(start.anchorRect.left);

      const center = await renderFloating(layout, {
        side: 'bottom',
        align: 'center',
      });
      expect(
        center.floatingRect.left + center.floatingRect.width / 2,
      ).toBeCloseTo(center.anchorRect.left + center.anchorRect.width / 2);

      const end = await renderFloating(layout, {
        side: 'bottom',
        align: 'end',
      });
      expect(end.floatingRect.right).toBeCloseTo(end.anchorRect.right);

      const vertical = await renderFloating(layout, {
        side: 'right',
        align: 'end',
      });
      expect(vertical.floatingRect.bottom).toBeCloseTo(
        vertical.anchorRect.bottom,
      );
    });

    it('opens a gap off the edge with sideOffset', async () => {
      const bottom = await renderFloating(layout, {
        side: 'bottom',
        sideOffset: 10,
      });
      expect(bottom.floatingRect.top).toBeCloseTo(
        bottom.anchorRect.bottom + 10,
      );

      const top = await renderFloating(layout, { side: 'top', sideOffset: 10 });
      expect(top.floatingRect.bottom).toBeCloseTo(top.anchorRect.top - 10);

      const left = await renderFloating(layout, {
        side: 'left',
        sideOffset: 10,
      });
      expect(left.floatingRect.right).toBeCloseTo(left.anchorRect.left - 10);
    });

    it('nudges along the edge with alignOffset, inverting for end', async () => {
      const start = await renderFloating(layout, {
        side: 'bottom',
        align: 'start',
        alignOffset: 6,
      });
      expect(start.floatingRect.left).toBeCloseTo(start.anchorRect.left + 6);

      // Positive offsets push an end-aligned window back toward start.
      const end = await renderFloating(layout, {
        side: 'bottom',
        align: 'end',
        alignOffset: 6,
      });
      expect(end.floatingRect.right).toBeCloseTo(end.anchorRect.right - 6);

      const vertical = await renderFloating(layout, {
        side: 'right',
        align: 'start',
        alignOffset: 6,
      });
      expect(vertical.floatingRect.top).toBeCloseTo(
        vertical.anchorRect.top + 6,
      );
    });

    it('ignores alignOffset when centered', async () => {
      // floating-ui's `offset` applies the alignment axis only to
      // start/end placements; the CSS follows suit so the two agree.
      const center = await renderFloating(layout, {
        side: 'bottom',
        align: 'center',
        alignOffset: 6,
      });
      expect(
        center.floatingRect.left + center.floatingRect.width / 2,
      ).toBeCloseTo(center.anchorRect.left + center.anchorRect.width / 2);
    });

    it('binds to an anchor-relative point instead of an edge', async () => {
      const point = { x: 30, y: 70 };

      // Growing down-right: the window's top-left corner sits on the point.
      const downRight = await renderFloating(layout, {
        point,
        side: 'bottom',
        align: 'start',
      });
      expect(downRight.floatingRect.left).toBeCloseTo(
        downRight.anchorRect.left + 30,
      );
      expect(downRight.floatingRect.top).toBeCloseTo(
        downRight.anchorRect.top + 70,
      );

      // Growing up: the window's bottom edge sits on the point.
      const up = await renderFloating(layout, {
        point,
        side: 'top',
        align: 'start',
      });
      expect(up.floatingRect.bottom).toBeCloseTo(up.anchorRect.top + 70);

      // End alignment: the far edge sits on the point.
      const end = await renderFloating(layout, {
        point,
        side: 'bottom',
        align: 'end',
      });
      expect(end.floatingRect.right).toBeCloseTo(end.anchorRect.left + 30);

      // Centered growth splits the window across the point.
      const centered = await renderFloating(layout, {
        point,
        side: 'bottom',
        align: 'center',
      });
      expect(
        centered.floatingRect.left + centered.floatingRect.width / 2,
      ).toBeCloseTo(centered.anchorRect.left + 30);

      // Sideways growth: the surface's left edge sits on the point.
      const rightward = await renderFloating(layout, {
        point,
        side: 'right',
        align: 'start',
      });
      expect(rightward.floatingRect.left).toBeCloseTo(
        rightward.anchorRect.left + 30,
      );
      expect(rightward.floatingRect.top).toBeCloseTo(
        rightward.anchorRect.top + 70,
      );
    });

    it('applies offsets from the point in point mode', async () => {
      const point = { x: 30, y: 70 };

      const gapped = await renderFloating(layout, {
        point,
        side: 'bottom',
        align: 'start',
        sideOffset: 10,
        alignOffset: 6,
      });
      expect(gapped.floatingRect.top).toBeCloseTo(
        gapped.anchorRect.top + 70 + 10,
      );
      expect(gapped.floatingRect.left).toBeCloseTo(
        gapped.anchorRect.left + 30 + 6,
      );

      // Growing up, the gap opens above the point.
      const upward = await renderFloating(layout, {
        point,
        side: 'top',
        align: 'start',
        sideOffset: 10,
      });
      expect(upward.floatingRect.bottom).toBeCloseTo(
        upward.anchorRect.top + 70 - 10,
      );
    });

    it('seats the arrow at the alignment corner, clear of the radius', async () => {
      // The seat is the CSS one in both modes: the corner for start/end,
      // nudged in by the surface radius; the middle for center. Given
      // room the tether never moves it, so the modes agree.
      const nudge = parseFloat(radius[3]);

      const start = await renderFloating(layout, {
        side: 'bottom',
        align: 'start',
        radius: 3,
        arrow: {},
      });
      expect(start.arrowRect!.left).toBeCloseTo(
        start.floatingRect.left + nudge,
      );
      expect(start.arrowRect!.top).toBeCloseTo(start.anchorRect.bottom);

      const center = await renderFloating(layout, {
        side: 'bottom',
        align: 'center',
        radius: 3,
        arrow: {},
      });
      expect(center.arrowRect!.left + center.arrowRect!.width / 2).toBeCloseTo(
        center.floatingRect.left + center.floatingRect.width / 2,
      );

      const end = await renderFloating(layout, {
        side: 'right',
        align: 'end',
        radius: 3,
        arrow: {},
      });
      expect(end.arrowRect!.bottom).toBeCloseTo(
        end.floatingRect.bottom - nudge,
      );
      expect(end.arrowRect!.left).toBeCloseTo(end.anchorRect.right);
    });

    it('sizes the arrow from its config, turned to face the anchor', async () => {
      const below = await renderFloating(layout, {
        side: 'bottom',
        arrow: { base: 16, depth: 8 },
      });
      expect(below.arrowRect!.width).toBeCloseTo(16);
      expect(below.arrowRect!.height).toBeCloseTo(8);

      // Beside the anchor, the base stands on its end.
      const beside = await renderFloating(layout, {
        side: 'right',
        arrow: { base: 16, depth: 8 },
      });
      expect(beside.arrowRect!.width).toBeCloseTo(8);
      expect(beside.arrowRect!.height).toBeCloseTo(16);

      const fallback = await renderFloating(layout, {
        side: 'bottom',
        arrow: {},
      });
      expect(fallback.arrowRect!.width).toBeCloseTo(12);
      expect(fallback.arrowRect!.height).toBeCloseTo(6);
    });

    it('clamps the point to the anchor box', async () => {
      // A point taken before the anchor shrank would otherwise leave the
      // window hanging off a spot outside it.
      const beyond = await renderFloating(layout, {
        point: { x: 150, y: -20 },
        side: 'bottom',
        align: 'start',
      });
      expect(beyond.floatingRect.left).toBeCloseTo(beyond.anchorRect.right);
      expect(beyond.floatingRect.top).toBeCloseTo(beyond.anchorRect.top);
    });
  });
});

describe('FloatingWindow tether', () => {
  it('re-resolves the placement when middleware says so', async () => {
    // A middleware that always asks for the opposite side. Whether the
    // page needed the flip is floating-ui's business; that the window
    // honors the answer is ours.
    const flipToTop: Middleware = {
      name: 'test-flip',
      fn: ({ placement }) =>
        placement === 'top' ? {} : { reset: { placement: 'top' } },
    };

    const { container } = render(() => (
      <div class={fixture.stage}>
        <FloatingRoot display="block" class={fixture.anchorBox} testId="anchor">
          <FloatingWindow
            testId="window"
            side="bottom"
            tether={{ middleware: [flipToTop] }}
          >
            <FloatingBody testId="surface" class={fixture.surface}>
              content
            </FloatingBody>
          </FloatingWindow>
        </FloatingRoot>
      </div>
    ));

    const window = container.querySelector('[data-side]')!;
    await settled(window);

    const anchorRect = within(container)
      .getByTestId('anchor')
      .getBoundingClientRect();
    const floatingRect = window.getBoundingClientRect();

    expect(window.getAttribute('data-side')).toBe('top');
    expect(floatingRect.bottom).toBeCloseTo(anchorRect.top);
  });

  it('measures again when the requested side changes', async () => {
    // Nothing the browser reports moves when only the request does, so
    // the measurement would otherwise keep standing in for the old side.
    const [side, setSide] = createSignal<'bottom' | 'top'>('bottom');

    const { container } = render(() => (
      <div class={fixture.stage}>
        <FloatingRoot display="block" class={fixture.anchorBox} testId="anchor">
          <FloatingWindow
            testId="window"
            side={side()}
            tether={{ middleware: [] }}
          >
            <FloatingBody testId="surface" class={fixture.surface}>
              content
            </FloatingBody>
          </FloatingWindow>
        </FloatingRoot>
      </div>
    ));

    const window = container.querySelector('[data-side]')!;
    await settled(window);
    expect(window.getAttribute('data-side')).toBe('bottom');

    // The observers behind the tether each report once as they start,
    // and any of those would measure the new side by accident. Let them
    // go quiet so the request is the only thing left to react to.
    await new Promise((resolve) => setTimeout(resolve, 250));

    setSide('top');

    const anchorRect = within(container)
      .getByTestId('anchor')
      .getBoundingClientRect();

    await waitFor(() => {
      expect(window.getAttribute('data-side')).toBe('top');
      expect(window.getBoundingClientRect().bottom).toBeCloseTo(anchorRect.top);
    });
  });

  it('stands down when the tether is withdrawn', async () => {
    const flipToTop: Middleware = {
      name: 'test-flip',
      fn: ({ placement }) =>
        placement === 'top' ? {} : { reset: { placement: 'top' } },
    };

    const [tether, setTether] = createSignal<FloatingTether | undefined>({
      middleware: [flipToTop],
    });

    const { container } = render(() => (
      <div class={fixture.stage}>
        <FloatingRoot display="block" class={fixture.anchorBox} testId="anchor">
          <FloatingWindow testId="window" side="bottom" tether={tether()}>
            <FloatingBody testId="surface" class={fixture.surface}>
              content
            </FloatingBody>
          </FloatingWindow>
        </FloatingRoot>
      </div>
    ));

    const window = container.querySelector('[data-side]')!;
    await settled(window);
    expect(window.getAttribute('data-side')).toBe('top');

    // Withdrawn, the window forgets the measurement along with the flip
    // it asked for: back to the requested placement, painted by CSS.
    setTether(undefined);

    const anchorRect = within(container)
      .getByTestId('anchor')
      .getBoundingClientRect();

    await vi.waitFor(() => expect(window).not.toHaveAttribute('data-tethered'));
    expect(window.getAttribute('data-side')).toBe('bottom');
    expect(window.getBoundingClientRect().top).toBeCloseTo(anchorRect.bottom);
  });

  /** A middleware that drags the subject along the x axis, as `shift` would. */
  const nudgeX = (by: number): Middleware => ({
    name: 'test-nudge',
    fn: ({ x }) => ({ x: x + by }),
  });

  /** Render a start-aligned, arrowed window dragged `by` px along the edge. */
  const renderNudged = async (by: number) => {
    const { container } = render(() => (
      <div class={fixture.stage}>
        <FloatingRoot display="block" class={fixture.anchorBox} testId="anchor">
          <FloatingWindow
            testId="window"
            side="bottom"
            align="start"
            arrow={{}}
            tether={{ middleware: [nudgeX(by)] }}
          >
            <FloatingBody testId="surface" class={fixture.surface}>
              content
            </FloatingBody>
          </FloatingWindow>
        </FloatingRoot>
      </div>
    ));

    await settled(container.querySelector('[data-side]')!);

    const anchorRect = within(container)
      .getByTestId('anchor')
      .getBoundingClientRect();
    const arrow = within(container).getByTestId('window-arrow');

    return { anchorRect, arrow, arrowRect: arrow.getBoundingClientRect() };
  };

  it('slides the arrow only as far as the anchor demands', async () => {
    // Dragged 50 left of its start seat, the surface's corner is off the
    // anchor. The arrow slides forward until its base begins on the
    // anchor's edge — and no further.
    const { anchorRect, arrow, arrowRect } = await renderNudged(-50);

    expect(arrowRect.left).toBeCloseTo(anchorRect.left);
    expect(arrowRect.top).toBeCloseTo(anchorRect.bottom);
    expect(arrow).not.toHaveAttribute('data-hidden');
  });

  it('hides the arrow once the anchor cannot hold it', async () => {
    // Dragged clear of the anchor: nothing to point at.
    const { arrow } = await renderNudged(200);

    expect(arrow).toHaveAttribute('data-hidden');
  });
});
