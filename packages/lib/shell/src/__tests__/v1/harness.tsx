/**
 * The Solid 1 half of `#testing`: what a shell component expects around
 * it, on router 1 and meta 0.29. `../v2/harness.tsx` is the other half.
 */

import { MetaProvider } from '@solidjs/meta';
import { MemoryRouter, Route } from '@solidjs/router';
import type { JSX } from 'solid-js';

/**
 * A router and a place for head tags, as the host app supplies them.
 * The children are the one page, at `/`.
 */
export const Host = (props: { children: JSX.Element }) => (
  <MetaProvider>
    <MemoryRouter>
      <Route path="*" component={() => <>{props.children}</>} />
    </MemoryRouter>
  </MetaProvider>
);
