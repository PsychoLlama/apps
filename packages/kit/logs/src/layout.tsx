import type { JSX } from '@solidjs/web';
import { Frame } from '@kit/shell';

/**
 * The logs layout: the `<main>` frame for every `/logs/*` route. Each route
 * renders its own `LogsView` inside, so the breadcrumb can name the page in
 * view without the layout reverse-engineering the route.
 *
 * Beneath it, `LogsPage` renders the archive index at `/logs`.
 */
export const LogsLayout = (props: { children?: JSX.Element }) => (
  <Frame>{props.children}</Frame>
);
