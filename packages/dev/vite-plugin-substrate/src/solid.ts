import {
  solidStart as solidStartPlugin,
  type SolidStartOptions,
} from '@solidjs/start/config';
import solid2Plugin from '@solidjs/vite-plugin';
import {
  defaultClientConditions,
  defaultServerConditions,
  type Plugin,
  type PluginOption,
} from 'vite';
import solidPlugin, { type Options as SolidOptions } from 'vite-plugin-solid';
import { eraseOverloadSignatures } from '@dev/babel-plugin-erase-overload-signatures';

/**
 * Edits plugin options in place. They arrive with the house defaults
 * already applied.
 */
export type Configure<Options> = (options: Options) => void;

// Solid also accepts `babel` as a per-file function. Only the object
// form is allowed here, so configure functions can append to the house
// plugins.
type BabelConfig = Exclude<
  NonNullable<SolidOptions['babel']>,
  (...args: never[]) => unknown
>;

/** `vite-plugin-solid` options, with `babel` limited to an object. */
export interface SolidPluginOptions extends Omit<
  Partial<SolidOptions>,
  'babel'
> {
  babel?: BabelConfig;
}

/** SolidStart options, with `solid.babel` limited to an object. */
export interface SolidStartPluginOptions extends Omit<
  SolidStartOptions,
  'solid'
> {
  solid?: SolidPluginOptions;
}

const solidDefaults = (): SolidPluginOptions => ({
  babel: { plugins: [eraseOverloadSignatures()] },
});

/** Plain `vite-plugin-solid` with the house defaults, for packages. */
export const solid = (
  configure: Configure<SolidPluginOptions> | undefined,
): PluginOption => {
  const options = solidDefaults();
  configure?.(options);

  return solidPlugin(options);
};

/**
 * The export condition that selects the Solid 2 half of a package that
 * runs on both versions, such as `@lib/solid-compat`.
 */
export const SOLID_2_CONDITION = 'solid2';

/**
 * Set the `solid2` condition, in the browser and on the server alike.
 *
 * Which copy of Solid an import reaches is left to whoever builds.
 * Workspace libraries are consumed as source and still depend on Solid 1
 * themselves, so a Solid 2 build has to point their `solid-js` imports
 * at Solid 2.
 */
const solid2Condition = (): Plugin => ({
  name: 'substrate:solid-2-condition',
  config: () => ({
    resolve: {
      // Naming any condition replaces Vite's defaults, so they are
      // named again.
      conditions: [SOLID_2_CONDITION, ...defaultClientConditions],
    },
    ssr: {
      resolve: {
        conditions: [SOLID_2_CONDITION, ...defaultServerConditions],
      },
    },
  }),
});

/**
 * Solid 2's own Vite plugin, for packages.
 *
 * Its refresh pass redeclares a component that has overload signatures,
 * as `solid-refresh` did, so they are erased first. That costs a Babel
 * pass the plugin otherwise does without.
 */
export const solid2 = (): PluginOption => [
  solid2Plugin({ babel: { plugins: [eraseOverloadSignatures()] } }),
  solid2Condition(),
];

/**
 * SolidStart with the house defaults, for apps. It wraps its own copy of
 * the Solid plugin, configured by `configureSolid` first and then
 * `configureStart` (as its `solid` options).
 */
export const solidStart = (
  configureSolid: Configure<SolidPluginOptions> | undefined,
  configureStart: Configure<SolidStartPluginOptions> | undefined,
): PluginOption => {
  const solidOptions = solidDefaults();
  const options: SolidStartPluginOptions = {
    solid: solidOptions,

    // Suppresses the dev toolbar added in 2.0.0-rc.2, which otherwise
    // pins a persistent overlay to every dev page. Turning it off swaps
    // `<DevToolbar>` back out for the plain error boundary, so uncaught
    // errors still surface — just as the 500 fallback plus a console
    // trace instead of the toolbar's error viewer.
    devOverlay: false,
  };

  configureSolid?.(solidOptions);
  configureStart?.(options);

  return solidStartPlugin(options);
};
