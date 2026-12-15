import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { styleText } from 'node:util';
import type { BaseFileSystemRouter } from 'filesystem-routing';
import type { BuildEnvironment, Plugin } from 'vite';
import { assert } from '@lib/assert';
import { planRoutes, type Page } from './plan.ts';

/** Only the path reaches the page. The host is never served. */
const ORIGIN = 'http://localhost';

/** Sizes print the way Vite's own build report prints them. */
const KILOBYTES = new Intl.NumberFormat('en', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Options for {@link prerender}. */
export interface PrerenderConfig {
  /** The app's scanned route directory. */
  routes: BaseFileSystemRouter;

  /**
   * Hears the errors a server contains: ones it catches at a boundary
   * and answers `200` around. Called once, before any page renders, with
   * what to call for each. A page that reports one fails.
   */
  watchErrors?: (report: ReportError) => void | Promise<void>;
}

/**
 * Reports an error the server contained while answering `request`, as
 * handed to {@link PrerenderConfig.watchErrors}. One with no request is
 * ignored: there is no page to fail.
 */
export type ReportError = (
  error: unknown,
  request: Request | undefined,
) => void;

/** The server build's entry: anything that answers a `Request`. */
interface ServerEntry {
  default: { fetch(request: Request): Response | Promise<Response> };
}

/** A page written to disk. */
interface Rendered {
  /** Where the HTML landed, from the public dir root. */
  file: string;

  /** Size of the HTML in bytes. */
  size: number;
}

/**
 * Vite plugin that renders every page route to static HTML once the app
 * is built, by calling the server build's `fetch` handler. The HTML lands
 * in the client build's output directory, beside its assets.
 *
 * See `planPages` for what each kind of route becomes. A page that
 * answers anything but `200` fails the build, and so does one that
 * rendered an error, where `watchErrors` can hear of it.
 *
 * Shells need their rewrites in `_redirects`: pass `planRoutes(routes)`'s
 * `rewrites` to the redirects plugin.
 */
export const prerender = (config: PrerenderConfig): Plugin => {
  let serverEntry: string | undefined;

  return {
    name: '@dev/vite-plugin-prerender',
    apply: 'build',

    /** Notes the server entry's file name, which the bundler decides. */
    generateBundle(_options, bundle) {
      if (this.environment.config.consumer !== 'server') return;

      const entry = Object.values(bundle).find(
        (file) => file.type === 'chunk' && file.isEntry,
      );

      serverEntry = entry?.fileName;
    },

    buildApp: {
      /**
       * After every environment is built: rendering runs the server
       * build and writes into the client build.
       */
      order: 'post',
      async handler(builder) {
        const started = performance.now();
        const environments = Object.values(builder.environments);

        // Solid 2's plugin builds only the client when another plugin
        // has a hand in the app build, and leaves the rest to it.
        // SolidStart has built everything by now.
        for (const environment of environments) {
          if (!environment.isBuilt) await builder.build(environment);
        }

        const client = environments.find(isConsumer('client'));
        const server = environments.find(isConsumer('server'));

        assert(
          client && server && serverEntry,
          'Prerendering needs a client and a server build.',
        );

        // The first error each page's request ran into, by its URL.
        const contained = new Map<string, unknown>();

        await config.watchErrors?.((error, request) => {
          if (request && !contained.has(request.url)) {
            contained.set(request.url, error);
          }
        });

        const entry = pathToFileURL(join(outDir(server), serverEntry));
        const publicDir = outDir(client);
        const [{ pages }, app] = await Promise.all([
          planRoutes(config.routes),
          import(entry.href) as Promise<ServerEntry>,
        ]);

        const results = await Promise.allSettled(
          pages.map((page) => render(app, page, publicDir, contained)),
        );

        const failures = results
          .filter((result) => result.status === 'rejected')
          .map((result) => result.reason as Error);

        if (failures.length > 0) throw new PrerenderError(failures);

        const rendered = results
          .filter((result) => result.status === 'fulfilled')
          .map((result) => result.value);

        builder.config.logger.info(
          report(
            rendered,
            relative(builder.config.root, publicDir),
            performance.now() - started,
          ),
        );
      },
    },
  };
};

/**
 * Raised when pages fail to prerender. `errors` holds one per page,
 * naming its route.
 */
export class PrerenderError extends AggregateError {
  constructor(errors: readonly Error[]) {
    const list = errors.map((error) => `  ${error.message}`).join('\n');

    super(errors, `Failed to prerender:\n${list}`);
    this.name = 'PrerenderError';
  }
}

/**
 * One page's failure. The message says everything there is to know, so
 * it carries no stack of its own to repeat under the build's.
 */
class RenderError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'RenderError';
    this.stack = `${this.name}: ${message}`;
  }
}

const isConsumer =
  (consumer: 'client' | 'server') => (environment: BuildEnvironment) =>
    environment.config.consumer === consumer;

const outDir = ({ config }: BuildEnvironment) =>
  resolve(config.root, config.build.outDir);

/** Renders one page into the public dir, or throws naming its route. */
const render = async (
  app: ServerEntry,
  page: Page,
  publicDir: string,
  contained: ReadonlyMap<string, unknown>,
): Promise<Rendered> => {
  const request = new Request(new URL(page.url, ORIGIN));
  const response = await Promise.resolve(app.default.fetch(request)).catch(
    (cause: unknown) => {
      throw new RenderError(`${page.route} threw`, { cause });
    },
  );

  // Read the body either way, so a failed render doesn't leave its
  // stream open.
  const html = await response.text();

  if (response.status !== 200) {
    throw new RenderError(`${page.route} [${response.status}]`);
  }

  if (contained.has(request.url)) {
    throw new RenderError(`${page.route} rendered an error`, {
      cause: contained.get(request.url),
    });
  }

  const file = join(publicDir, page.file);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);

  return { file: page.file, size: Buffer.byteLength(html) };
};

/** A build report in the shape of Vite's: a count, each file, the time. */
const report = (pages: Rendered[], publicDir: string, elapsed: number) => {
  const sizes = pages.map((page) => `${KILOBYTES.format(page.size / 1000)} kB`);
  const fileWidth = Math.max(...pages.map((page) => page.file.length));
  const sizeWidth = Math.max(...sizes.map((size) => size.length));

  return [
    `${styleText('green', '✓')} ${pages.length} pages prerendered.`,
    ...pages.map(
      (page, index) =>
        styleText('dim', publicDir) +
        styleText('green', page.file.padEnd(fileWidth)) +
        styleText(['bold', 'dim'], `  ${sizes[index].padStart(sizeWidth)}`),
    ),
    styleText('green', `✓ prerendered in ${Math.round(elapsed)}ms`),
  ].join('\n');
};
