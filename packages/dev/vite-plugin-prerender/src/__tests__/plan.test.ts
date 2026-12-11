import { planPages, PlanError } from '../plan.ts';

describe('planPages', () => {
  describe('fixed paths', () => {
    it('renders the root to `/index.html`', () => {
      expect(planPages(['/']).pages).toEqual([
        { route: '/', url: '/', file: '/index.html' },
      ]);
    });

    it('renders a path to its own directory index', () => {
      expect(planPages(['/settings', '/a/b']).pages).toEqual([
        { route: '/a/b', url: '/a/b', file: '/a/b/index.html' },
        { route: '/settings', url: '/settings', file: '/settings/index.html' },
      ]);
    });

    it('needs no rewrites', () => {
      expect(planPages(['/', '/settings']).rewrites).toEqual([]);
    });

    it('treats a layout and its nested index as one page', () => {
      expect(planPages(['/logs', '/logs/']).pages).toEqual([
        { route: '/logs', url: '/logs', file: '/logs/index.html' },
      ]);
    });

    it('strips route groups', () => {
      expect(planPages(['/(marketing)/about']).pages).toEqual([
        { route: '/about', url: '/about', file: '/about/index.html' },
      ]);
    });
  });

  describe('the root catch-all', () => {
    it('renders to `/404.html`', () => {
      expect(planPages(['/*404'])).toEqual({
        pages: [{ route: '/*404', url: '/404', file: '/404.html' }],
        rewrites: [],
      });
    });

    it('ignores what the catch-all is named', () => {
      expect(planPages(['/*missing']).pages[0]?.file).toBe('/404.html');
    });

    it('rejects a nested catch-all', () => {
      expect(() => planPages(['/docs/*path'])).toThrow(PlanError);
    });
  });

  describe('params', () => {
    it('renders one shell under `/_dynamic/`', () => {
      expect(planPages(['/group/:id']).pages).toEqual([
        {
          route: '/group/:id',
          url: '/group/%5Bid%5D',
          file: '/_dynamic/group/[id].html',
        },
      ]);
    });

    it('rewrites every value to the shell', () => {
      expect(planPages(['/group/:id']).rewrites).toEqual([
        ['/group/:id', '/_dynamic/group/%5Bid%5D', 200],
      ]);
    });

    it('drops the trailing slash of a nested index', () => {
      expect(planPages(['/group/:id/']).rewrites).toEqual([
        ['/group/:id', '/_dynamic/group/%5Bid%5D', 200],
      ]);
    });

    it('handles several params', () => {
      expect(planPages(['/:org/:repo']).rewrites).toEqual([
        ['/:org/:repo', '/_dynamic/%5Borg%5D/%5Brepo%5D', 200],
      ]);
    });

    it('orders rewrites deepest first', () => {
      const { rewrites } = planPages(['/group/:id', '/group/:id/settings']);

      expect(rewrites.map(([source]) => source)).toEqual([
        '/group/:id/settings',
        '/group/:id',
      ]);
    });

    it('rejects an optional param', () => {
      expect(() => planPages(['/blog/:page?'])).toThrow(PlanError);
    });

    it('rejects a param name Cloudflare would misread', () => {
      expect(() => planPages(['/:user-id'])).toThrow(PlanError);
    });

    it('rejects a param that shares its segment', () => {
      expect(() => planPages(['/post-:id'])).toThrow(PlanError);
    });
  });

  it('sorts pages by output file', () => {
    const { pages } = planPages(['/settings', '/*404', '/', '/group/:id']);

    expect(pages.map((page) => page.file)).toEqual([
      '/404.html',
      '/_dynamic/group/[id].html',
      '/index.html',
      '/settings/index.html',
    ]);
  });
});
