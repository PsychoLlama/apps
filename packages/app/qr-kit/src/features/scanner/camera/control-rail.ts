import { seq, task, withTeardown } from '@lib/effects-next';
import { createCell } from '@lib/state-next';
import { railUpright } from './camera-view.css';

/**
 * Whether the feed's control rail is standing up along the side, as a
 * live accessor. CSS lays the rail out on its own; this is for the one
 * thing a media query can't turn, the zoom slider's axis. Client-only; it
 * reads `matchMedia`.
 */
export const $railUpright = seq([
  task(() => {
    const media = matchMedia(railUpright);
    const [upright, setUpright] = createCell(media.matches);
    const update = (event: MediaQueryListEvent) => setUpright(event.matches);

    media.addEventListener('change', update);
    return withTeardown(upright, () =>
      media.removeEventListener('change', update),
    );
  }),
]);
