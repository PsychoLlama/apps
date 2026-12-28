import { detectOverflow, type Middleware } from '@floating-ui/dom';
import { layoutList, type SelectLayout } from './layout';

/**
 * How close the list may come to the edge of whatever clips it, in px.
 * Upstream's `CONTENT_MARGIN`.
 */
export const COLLISION_PADDING = 10;

/** The elements a list lines up by. */
export interface OverlayElements {
  /** The trigger's text. */
  value: HTMLElement;

  /** The option to put over the trigger. */
  option: HTMLElement;

  /** That option's text. */
  optionText: HTMLElement;
}

/** Name the layout is reported under, in `middlewareData`. */
export const OVERLAY = 'selectOverlay';

/**
 * Lays the list over its trigger and reports the result as
 * `middlewareData.selectOverlay`. It measures the list's natural size,
 * so it has to run before a layout is applied.
 *
 * The room comes from floating-ui, which knows about every `overflow`
 * ancestor rather than only the viewport.
 */
export const overlay = (elements: OverlayElements): Middleware => ({
  name: OVERLAY,
  async fn(state) {
    const { rects } = state;
    const list = state.elements.floating;

    const overflow = await detectOverflow(state, {
      elementContext: 'reference',
      padding: COLLISION_PADDING,
    });

    const { paddingTop, paddingBottom } = getComputedStyle(list);
    const triggerBox = state.elements.reference.getBoundingClientRect();
    const listBox = list.getBoundingClientRect();
    const optionBox = elements.option.getBoundingClientRect();

    // Client rects carry the scale of any transformed ancestor. The rest
    // of the measurement doesn't.
    const scaleX = triggerBox.width / rects.reference.width || 1;
    const scaleY = triggerBox.height / rects.reference.height || 1;
    const textX = (text: HTMLElement, box: DOMRect | typeof triggerBox) =>
      (text.getBoundingClientRect().left - box.left) / scaleX;

    const data: SelectLayout = layoutList({
      trigger: {
        width: rects.reference.width,
        height: rects.reference.height,
        textX: textX(elements.value, triggerBox),
      },
      list: {
        width: rects.floating.width,
        height: list.scrollHeight,
        padding: parseFloat(paddingTop) + parseFloat(paddingBottom),
      },
      option: {
        middle:
          (optionBox.top + optionBox.height / 2 - listBox.top) / scaleY +
          list.scrollTop,
        height: optionBox.height / scaleY,
        textX: textX(elements.optionText, listBox),
      },
      room: {
        top: -overflow.top,
        right: -overflow.right,
        bottom: -overflow.bottom,
        left: -overflow.left,
      },
    });

    return { data };
  },
});
