/// <reference types="filesystem-routing/types" />
import type { RouteDefinition } from '@solidjs/router';
import { createMemo, lazy, type Component, type JSX } from 'solid-js';
import type { FileRouteTreeEntry } from 'virtual:file-routes';

export interface FileRoutesProps {
  /** The `pageRoutes` export of `virtual:file-routes`. */
  entries: readonly FileRouteTreeEntry[];
}

/**
 * Route definitions for a `filesystem-routing` page tree, as a child of
 * `<Router>`. Stands in for `@solidjs/router/fs`, which only ships with
 * router 2 (Solid 2). Delete once apps are on Solid 2.
 *
 * Solid 1 only, so it has an entry point of its own
 * (`@lib/solid-compat/file-routes`) and no Solid 2 half.
 *
 * The app imports the manifest and passes it in, so this package
 * resolves without the `fileRoutes()` Vite plugin.
 */
export const FileRoutes = (props: FileRoutesProps): JSX.Element => {
  const routes = createMemo(() => toRoutes(props.entries));

  // `<Router>` reads route definitions from its resolved children.
  return routes as unknown as JSX.Element;
};

const toRoutes = (entries: readonly FileRouteTreeEntry[]): RouteDefinition[] =>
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
      children: entry.children && toRoutes(entry.children),
    };
  });
