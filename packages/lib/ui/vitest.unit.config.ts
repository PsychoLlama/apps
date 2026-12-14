import { dualUnitConfig } from '@dev/vitest-config/unit-dual';

// Part of the way through its port to Solid 2. The components listed
// here run on both versions. See `docs/solid-2.md`.
export default dualUnitConfig({
  solid2Include: [
    'src/components/{button,card,container,flex,grid,heading,inset,text}/**/*.test.{ts,tsx}',
  ],
});
