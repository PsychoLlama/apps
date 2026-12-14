import type { RouteDefinition } from '@solidjs/router';
import type { FileRouteTreeEntry } from 'virtual:file-routes';
import { FileRoutes } from '../file-routes';

const Page = () => null;

const page = (
  path: string,
  extra: Partial<FileRouteTreeEntry> = {},
): FileRouteTreeEntry => ({
  id: path,
  path,
  page: true,
  $component: {
    src: `src/routes${path}.tsx`,
    import: () => Promise.resolve({ default: Page }),
  },
  ...extra,
});

const render = (entries: FileRouteTreeEntry[]) =>
  (FileRoutes({ entries }) as unknown as () => RouteDefinition[])();

describe('FileRoutes', () => {
  it('emits a lazy component per page', () => {
    const [route] = render([page('/about')]);

    expect(route?.path).toBe('/about');
    expect(route?.component).toBeTypeOf('function');
  });

  it('marks routes as file-system routes', () => {
    const [route] = render([page('/about')]);

    expect(route?.info).toEqual({ filesystem: true });
  });

  it('spreads the `route` export into the definition', () => {
    const preload = () => undefined;
    const [route] = render([
      page('/blog/:id', {
        $$route: {
          require: () => ({ route: { preload, info: { title: 'Post' } } }),
        },
      }),
    ]);

    expect(route?.preload).toBe(preload);
    expect(route?.info).toEqual({ title: 'Post', filesystem: true });
  });

  it('keeps the manifest path over one in the `route` export', () => {
    const [route] = render([
      page('/blog/:id', {
        $$route: { require: () => ({ route: { path: '/elsewhere' } }) },
      }),
    ]);

    expect(route?.path).toBe('/blog/:id');
  });

  it('nests children under their layout', () => {
    const [layout] = render([page('/logs', { children: [page('/')] })]);
    const children = layout?.children as RouteDefinition[];

    expect(children).toHaveLength(1);
    expect(children[0]?.path).toBe('/');
  });

  it('leaves a route without a component ref componentless', () => {
    const [route] = render([{ id: '/api', path: '/api', page: true }]);

    expect(route?.component).toBeUndefined();
  });
});
