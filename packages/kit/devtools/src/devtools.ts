import { defineCell, defineCommand } from '@lib/state';

/**
 * Whether the devtools window is showing, live while anything holds it.
 * `<Devtools>` does, for as long as the app is mounted.
 */
export const $devtoolsOpen = defineCell(() => false);

/** Something asked for the devtools window. */
export const $devtoolsOpened = defineCommand(
  [$devtoolsOpen],
  ([, setOpen]) =>
    () =>
      setOpen(true),
);

/** The devtools window was dismissed. */
export const $devtoolsClosed = defineCommand(
  [$devtoolsOpen],
  ([, setOpen]) =>
    () =>
      setOpen(false),
);
