import type { RouteDefinition } from '@solidjs/router';
import { lazy, type Component } from 'solid-js';
import type { FileRouteTreeEntry } from 'virtual:file-routes';

/**
 * Turns a `filesystem-routing` page tree into `@solidjs/router` route
 * definitions. Stands in for `@solidjs/router/fs`, which only ships with
 * router 2 (Solid 2).
 */
export const fileRoutes = (
  entries: readonly FileRouteTreeEntry[],
): RouteDefinition[] =>
  entries.map((entry) => {
    const config = entry.$$route?.require().route as
      Partial<RouteDefinition> | undefined;

    const ref = entry.$component;
    const component =
      ref && 'import' in ref
        ? lazy(() => ref.import() as Promise<{ default: Component }>)
        : undefined;

    return {
      ...config,
      path: entry.path,
      component,
      info: { ...config?.info, filesystem: true },
      children: entry.children && fileRoutes(entry.children),
    };
  });
