/**
 * The Solid 2 half of `#testing`, selected by the `solid2` condition:
 * what a shell component expects around it, on router 2.
 * `../v1/harness.tsx` is the other half.
 */

import { createRouter, memoryHistory } from '@solidjs/router';
import type { JSX } from '@solidjs/web';

/**
 * A router, as the host app supplies it. The children are the one page,
 * at `/`. Head tags need nothing around them on Solid 2.
 */
export const Host = (props: { children: JSX.Element }) => {
  const Router = createRouter({
    routes: [{ path: '*', component: () => <>{props.children}</> }],
    history: memoryHistory('/'),
  });

  return <Router>{(page) => <>{page.children}</>}</Router>;
};
