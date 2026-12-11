import {
  stripRouteGroups,
  type BaseFileSystemRouter,
} from 'filesystem-routing';

/**
 * Shells live apart from every route. Rewrite sources are anchored at the
 * root, so none can match its own target, which Cloudflare would reject
 * as a loop.
 */
const SHELL_DIR = '/_dynamic';

/** A catch-all at the root, named or not: `/*` or `/*rest`. */
const ROOT_CATCH_ALL = /^\/\*[^/]*$/;

/**
 * Cloudflare's placeholder syntax. Anything else in a param name would be
 * read as a shorter placeholder followed by literal text.
 */
const PARAM = /^:[A-Za-z]\w*$/;

/** One HTML file to render. */
export interface Page {
  /** The route path this page came from, like `/group/:id`. */
  route: string;

  /** The URL path to render, percent-encoded. */
  url: string;

  /** Where the HTML lands, from the public dir root. */
  file: string;
}

/**
 * A Cloudflare `_redirects` rewrite: serve `destination` for `source`
 * without changing the URL.
 */
export type Rewrite = [source: string, destination: string, statusCode: 200];

/** What to prerender for a set of routes, and how Cloudflare finds it. */
export interface Plan {
  /** Sorted by output file. */
  pages: Page[];

  /**
   * One per shell, most specific first. Pass them to the redirects
   * plugin, so the service worker replays them offline too.
   */
  rewrites: Rewrite[];
}

/** Raised for a route that has no static form. */
export class PlanError extends Error {
  /** The route path as scanned. */
  readonly route: string;

  constructor(message: string, route: string) {
    super(`${message}: ${route}`);
    this.name = 'PlanError';
    this.route = route;
  }
}

/** Plans the pages of a scanned route directory. */
export const planRoutes = async (
  routes: BaseFileSystemRouter,
): Promise<Plan> => {
  const scanned = await routes.getRoutes();

  return planPages(
    scanned.filter((route) => route.page).map((route) => route.path),
  );
};

/**
 * Plans page route paths, in `filesystem-routing`'s pattern language:
 *
 * - A fixed path renders to `<path>/index.html`.
 * - The root catch-all is the not-found page, `/404.html`.
 * - A path with params renders once, as a shell under `/_dynamic/`, with
 *   a rewrite that serves it for every value. The page renders with each
 *   param set to its own name in brackets (`[id]`), so its first paint
 *   must not depend on the value.
 */
export const planPages = (paths: readonly string[]): Plan => {
  const routes = [...new Set(paths.map(normalize))].sort();
  const pages: Page[] = [];
  const rewrites: Rewrite[] = [];

  for (const route of routes) {
    if (ROOT_CATCH_ALL.test(route)) {
      pages.push({ route, url: '/404', file: '/404.html' });
    } else if (route.includes('*')) {
      throw new PlanError('Only the root catch-all can prerender', route);
    } else if (route.includes(':')) {
      const shell = toShell(route);
      pages.push({
        route,
        url: encodeURI(shell),
        file: `${SHELL_DIR}${shell}.html`,
      });

      // Extensionless and percent-encoded: Cloudflare redirects to the
      // normalized form of any other target, dropping the value.
      rewrites.push([route, encodeURI(`${SHELL_DIR}${shell}`), 200]);
    } else {
      pages.push({
        route,
        url: route,
        file: route === '/' ? '/index.html' : `${route}/index.html`,
      });
    }
  }

  return {
    pages: pages.sort((left, right) => compare(left.file, right.file)),
    rewrites: rewrites.sort(bySpecificity),
  };
};

/** A nested index is `/logs/` and its layout `/logs`: one page. */
const normalize = (path: string) =>
  stripRouteGroups(path).replace(/\/$/, '') || '/';

/** `/group/:id` → `/group/[id]` */
const toShell = (route: string) =>
  route
    .split('/')
    .map((segment) => {
      if (!segment.includes(':')) return segment;

      if (segment.endsWith('?')) {
        throw new PlanError('Optional params cannot prerender', route);
      }

      if (!PARAM.test(segment)) {
        throw new PlanError(
          `Cloudflare cannot match the param "${segment}"`,
          route,
        );
      }

      return `[${segment.slice(1)}]`;
    })
    .join('/');

/** Deeper paths first. Cloudflare takes the first rule that matches. */
const bySpecificity = ([left]: Rewrite, [right]: Rewrite) =>
  right.split('/').length - left.split('/').length || compare(left, right);

/** By code unit, so output doesn't depend on the machine's locale. */
const compare = (left: string, right: string) =>
  left < right ? -1 : left > right ? 1 : 0;
