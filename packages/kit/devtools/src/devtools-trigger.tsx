import type { JSX } from '@solidjs/web';
import { useAction } from '@lib/effects/solid';
import { Flex } from '@lib/ui';
import { $devtoolsOpened } from './devtools';
import * as css from './devtools-trigger.css';

/** How many taps in a row open the window. */
const TAPS_TO_OPEN = 5;

/** The longest pause between two taps that still count as a row. */
const MAX_PAUSE_MS = 500;

/**
 * Opens the developer tools when its content is tapped five times in a
 * row. Wrap it around anything that doesn't already respond to a tap,
 * like a heading. It adds nothing to the layout.
 */
export const DevtoolsTrigger = (props: { children: JSX.Element }) => {
  const [openDevtools] = useAction($devtoolsOpened);
  let taps = 0;
  let lastTap = -Infinity;

  const onTap = () => {
    const now = performance.now();
    taps = now - lastTap <= MAX_PAUSE_MS ? taps + 1 : 1;
    lastTap = now;

    if (taps < TAPS_TO_OPEN) return;
    taps = 0;
    openDevtools();
  };

  return (
    <Flex
      as="div"
      class={css.trigger}
      // Not `onClick`: Solid listens for that at the root, and iOS only
      // sends clicks to plain text when a listener is on or around it.
      ref={(element: HTMLElement) => element.addEventListener('click', onTap)}
    >
      {props.children}
    </Flex>
  );
};
