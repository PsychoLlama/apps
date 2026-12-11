import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { BaseFileSystemRouter } from 'filesystem-routing';
import type { BuildEnvironment, Plugin } from 'vite';
import { assert } from '@lib/assert';
import { planRoutes, type Page } from './plan.ts';

/** Options for {@link prerender}. */
export interface PrerenderConfig {
  /** The app's scanned route directory. */
  routes: BaseFileSystemRouter;
}

/** The server build's entry: anything that answers a `Request`. */
interface ServerEntry {
  default: { fetch(request: Request): Response | Promise<Response> };
}

/**
 * Vite plugin that renders every page route to static HTML once the app
 * is built, by calling the server build's `fetch` handler. The HTML lands
 * in the client build's output directory, beside its assets.
 *
 * See `planPages` for what each kind of route becomes. A page that
 * answers anything but `200` fails the build, like one that rendered an
 * error boundary.
 *
 * Shells need their rewrites in `_redirects`: pass `planRoutes(routes)`'s
 * `rewrites` to the redirects plugin.
 */
export const prerender = (config: PrerenderConfig): Plugin => {
  let serverEntry: string | undefined;

  return {
    name: '@dev/vite-plugin-prerender',
    apply: 'build',

    // Notes the server entry's file name, which the bundler decides.
    generateBundle(_options, bundle) {
      if (this.environment.config.consumer !== 'server') return;

      const entry = Object.values(bundle).find(
        (file) => file.type === 'chunk' && file.isEntry,
      );

      serverEntry = entry?.fileName;
    },

    buildApp: {
      // After every environment is built: rendering runs the server build
      // and writes into the client build.
      order: 'post',
      async handler(builder) {
        const environments = Object.values(builder.environments);
        const client = environments.find(isConsumer('client'));
        const server = environments.find(isConsumer('server'));

        assert(
          client && server && serverEntry,
          'Prerendering needs a client and a server build.',
        );

        const { pages } = await planRoutes(config.routes);
        const entry = join(outDir(server), serverEntry);
        const app = (await import(pathToFileURL(entry).href)) as ServerEntry;
        const failures: string[] = [];

        for (const page of pages) {
          const response = await app.default.fetch(
            new Request(new URL(page.url, ORIGIN)),
          );

          // Read the body either way, so a failed render doesn't leave
          // its stream open.
          const html = await response.text();

          if (response.status !== 200) {
            failures.push(`${page.route} [${response.status}]`);
            continue;
          }

          await write(join(outDir(client), page.file), html);
        }

        if (failures.length > 0) throw new PrerenderError(failures);

        builder.config.logger.info(describe(pages));
      },
    },
  };
};

/** Raised when pages answer with anything but `200`. */
export class PrerenderError extends Error {
  /** Each failed route with its status, like `/history [500]`. */
  readonly failures: readonly string[];

  constructor(failures: readonly string[]) {
    super(`Failed to prerender:\n  ${failures.join('\n  ')}`);
    this.name = 'PrerenderError';
    this.failures = failures;
  }
}

// Only the path reaches the page. The host is never served.
const ORIGIN = 'http://localhost';

const isConsumer =
  (consumer: 'client' | 'server') => (environment: BuildEnvironment) =>
    environment.config.consumer === consumer;

const outDir = ({ config }: BuildEnvironment) =>
  resolve(config.root, config.build.outDir);

const write = async (file: string, html: string) => {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
};

const describe = (pages: Page[]) =>
  [
    `prerendered ${pages.length} pages`,
    ...pages.map((page) => `  ${page.route} → ${page.file}`),
  ].join('\n');
