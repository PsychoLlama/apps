import { Script } from '@solidjs/meta';
import prelude from '../../../prelude.ts?inline-script';

/**
 * The Solid 2 half of `#meta/prelude`, selected by the `solid2`
 * condition. `../v1/prelude.tsx` is the other half.
 *
 * Render-blocking and inlined (no extra fetch): restamps the `<html>`
 * preference attributes from their persisted values, falling through to
 * the pre-rendered defaults on missing/invalid storage or when JS is
 * disabled. Render this after the theme-color tags it swaps.
 */
export const Prelude = () => (
  // Compiled at build time from our own source — not untrusted input.
  <Script>{prelude}</Script>
);
