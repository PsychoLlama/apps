import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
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
import type { ReportError } from '@dev/vite-plugin-prerender';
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

/** The part of the app's `@solidjs/web` server build this file calls. */
interface SolidWebServer {
  configureServerErrors: (config: {
    onError: (
      error: unknown,
      context: { event?: { request: Request } },
    ) => void;
  }) => void;
}

/**
 * Hears every error Solid 2's server render contains. It catches an
 * error at the nearest boundary and answers `200` with what is left of
 * the page, which a prerender must not ship.
 *
 * Reaches the app's own `@solidjs/web`, from the working directory. The
 * hook is global, so that copy shares it with the one bundled into the
 * app's server build.
 */
export const watchSolid2Errors = async (report: ReportError): Promise<void> => {
  const app = createRequire(resolve('package.json'));
  const web = pathToFileURL(app.resolve('@solidjs/web'));
  const { configureServerErrors } = (await import(web.href)) as SolidWebServer;

  configureServerErrors({
    onError: (error, { event }) => report(error, event?.request),
  });
};

/**
 * Solid 2's Vite plugin in start mode, for apps: it owns the entries,
 * the dev server, and a client and a server build, where SolidStart did
 * for Solid 1. The app is `src/app.tsx`, inside `src/document.tsx`.
 *
 * The server build answers a `Request` for any page, which is what the
 * prerenderer calls.
 */
export const solid2Start = (): PluginOption => [
  solid2Plugin({
    ssr: true,
    start: {
      app: 'src/app.tsx',
      document: 'src/document.tsx',
      clientSetup: 'src/client-setup.ts',

      // A static page has to be whole: nothing streams in behind it.
      renderMode: 'async',

      // A page that errors must fail its prerender, not ship a 500 page
      // or a page of fallback.
      productionErrorBoundary: false,
    },
    babel: { plugins: [eraseOverloadSignatures()] },
  }),
  solid2Condition(),
  appSolid2(),
];

/**
 * Resolve the router and the head tags from the app, whoever imports
 * them, as Solid's plugin already does for Solid itself.
 *
 * Workspace libraries are consumed as source and still depend on the
 * Solid 1 releases themselves.
 */
const appSolid2 = (): Plugin => ({
  name: 'substrate:app-solid-2',
  config: () => ({
    resolve: { dedupe: ['@solidjs/router', '@solidjs/meta'] },

    // One set of plugins for the client and the server build, as under
    // SolidStart. Plugins that carry something from one build to the
    // other, such as the prerenderer, depend on it.
    builder: { sharedPlugins: true },

    // Workspace packages are source, so the dev server has to compile
    // them for its server render too. Left alone it hands them to Node,
    // which can't load TypeScript, JSX or `.css.ts`.
    ssr: { noExternal: [/^@(?:app|lib|crate)\//] },
  }),
});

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
