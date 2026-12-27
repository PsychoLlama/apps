import { relative, resolve } from 'node:path';
import { normalizePath, type BuildEnvironment, type Plugin } from 'vite';
import { assert } from '@lib/assert';
import {
  getRedirectsApi,
  type RedirectsApi,
} from '@dev/vite-plugin-redirects/api';
import {
  OFFLINE_MANIFEST_SENTINEL,
  SERVICE_WORKER_FILE_NAME,
  SERVICE_WORKER_FILE_PATH,
} from './constants.ts';
import { writeOfflineManifest } from './offline-manifest/offline-manifest.ts';

/** Options for {@link serviceWorker}. */
export interface ServiceWorkerConfig {
  /** The service worker's entry module, relative to the Vite root. */
  path: string;

  /**
   * Whether builds inject an offline manifest. Defaults to `true`. Turn it
   * off for apps that don't serve offline: the worker sees no manifest, as
   * in development mode.
   */
  offline?: boolean;
}

/**
 * Vite plugin that serves and builds a service worker at a stable
 * `/service-worker.js`. Register it as a module worker
 * (`type: 'module'`).
 *
 * Builds also inject an offline manifest into the built worker, unless
 * `offline` is off or Vite's mode is `development`. Register this plugin
 * after any that add files to the client build's output, like a
 * prerenderer: the manifest lists what is there when its turn comes.
 */
export const serviceWorker = (config: ServiceWorkerConfig): Plugin => {
  let offline: boolean;
  let entry: string;
  let devUrl: string;
  let redirects: RedirectsApi | undefined;

  return {
    name: '@dev/vite-plugin-service-worker',

    // The worker ships with the browser bundle. Server environments never
    // see it.
    applyToEnvironment: (environment) =>
      environment.config.consumer === 'client',

    // Build-time constants, so code can read them without a runtime import
    // of this plugin.
    config(_config, { command, mode }) {
      // A development build must show the latest build, never a cached one.
      offline =
        (config.offline ?? true) &&
        command === 'build' &&
        mode !== 'development';

      return {
        define: {
          'import.meta.env.SERVICE_WORKER_PATH': JSON.stringify(
            SERVICE_WORKER_FILE_PATH,
          ),

          // A sentinel for `buildApp` to swap the manifest into.
          'import.meta.env.OFFLINE_MANIFEST': offline
            ? OFFLINE_MANIFEST_SENTINEL
            : 'undefined',
        },
      };
    },

    configResolved({ root, plugins }) {
      entry = resolve(root, config.path);
      devUrl = `/${normalizePath(relative(root, entry))}`;
      redirects = getRedirectsApi(plugins);
    },

    // Dev has no bundle, so point the stable URL at the source module and
    // let Vite transform it like any other.
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === SERVICE_WORKER_FILE_PATH) req.url = devUrl;
        next();
      });
    },

    // Emitted as a chunk of the client build rather than a build of its
    // own. An explicit `fileName` puts it at the root, unhashed, and its
    // imports of shared chunks come out relative to it.
    buildStart() {
      if (this.environment.mode !== 'build') return;

      this.emitFile({
        type: 'chunk',
        id: entry,
        fileName: SERVICE_WORKER_FILE_NAME,
      });
    },

    buildApp: {
      /**
       * After every environment is built, and after earlier plugins'
       * `post` hooks have added their files.
       */
      order: 'post',
      async handler(builder) {
        if (!offline) return;

        const client = Object.values(builder.environments).find(isClient);
        assert(client, 'The offline manifest needs a client build.');

        await writeOfflineManifest(
          resolve(client.config.root, client.config.build.outDir),
          client.config.build.assetsDir,
          redirects?.getCompiledRules() ?? [],
        );
      },
    },
  };
};

const isClient = (environment: BuildEnvironment) =>
  environment.config.consumer === 'client';
