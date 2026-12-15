import type { KnipConfig } from 'knip';

const config: KnipConfig = {
  ignoreExportsUsedInFile: true,

  // chromium-lock is provided by the nix devShell (a flake wrapper around
  // s6-setlock), not pnpm. The per-package `test:browser` scripts wrap vitest
  // in it to serialize Chromium.
  ignoreBinaries: ['chromium-lock'],

  // Each package runs its own suites from `vitest.{unit,browser}.config.ts`
  // (re-exporting the `@dev/vitest-config` presets). Packages don't list
  // `vitest` themselves (its binary comes from the root), so the plugin
  // must be enabled explicitly to credit the configs and test files.
  vitest: {
    config: ['vitest.{unit,browser}.config.ts'],
    entry: [
      'src/**/*.test.{ts,tsx}',
      'src/**/*.test-d.ts',
      'src/**/*.test.browser.{ts,tsx}',
    ],
  },
  workspaces: {
    '.': {
      entry: ['*.ts'],
      project: ['*.ts'],

      // treefmt is provided by the nix devShell, not pnpm, but the
      // root `fmt`/`fmt-check` scripts shell out to it.
      ignoreBinaries: ['treefmt'],
      ignoreDependencies: [
        'prettier', // invoked by treefmt
        '@vanilla-extract/css', // referenced by name in eslint.config.ts

        // Hoisted here so web packages resolve the icon data
        // `unplugin-icons` pulls in at runtime; not imported by name at
        // the root itself.
        '@iconify/json',

        // Named by `tsconfig.solid2.json` as the JSX import source. It
        // resolves through that file's `paths`, to the Solid 2 that
        // `@dev/vitest-config` owns.
        '@solidjs/web',
      ],
    },
    'packages/app/main': {
      // `!` on entries marks them as production-mode entries. These
      // runtime files are what `knip --production` walks to find
      // exports that are only kept alive by tests or build glue.
      // Sibling `.css.ts` files are reached via `import './foo.css'`
      // from their `.tsx`, but knip's resolver doesn't follow the
      // V-E `.css` -> `.css.ts` extension swap. Marking them as
      // production entries credits the design tokens they pull in.
      entry: [
        'src/routes/**/*.tsx!',
        'src/app.tsx!',
        'src/document.tsx!',
        'src/client-setup.ts!',
        'src/service-worker/index.ts!',
        'src/**/*.css.ts!',
        'vite.config.ts',
      ],

      // Project files need the production marker too: without it,
      // non-entry modules reached from production entries (e.g.
      // `branding/`) are skipped by `--production`, and the
      // dependencies only they import get reported as unused.
      project: ['src/**/*.{ts,tsx}!'],
      ignoreDependencies: [
        '@iconify/json', // used implicitly by unplugin-icons

        // Listed directly so Vite's dep scanner picks it up at
        // startup; without it, the transitive import (via
        // `@vanilla-extract/css` from `@lib/ui`) is discovered
        // mid-load and triggers a re-optimize that 504s in-flight
        // requests.
        '@vanilla-extract/dynamic',
      ],

      // On Solid 2: its build makes the entries, from the app, the
      // document around it and what runs before it hydrates. Skip
      // knip's vite auto-discovery; the entry list above is the source
      // of truth.
      vite: false,
    },
    'packages/app/icon-editor': {
      // On Solid 2: its build makes the entries, from the app, the
      // document around it and what runs before it hydrates. `.css.ts`
      // files are credited directly so the design tokens they pull in
      // count as used.
      entry: [
        'src/routes/**/*.tsx!',
        'src/app.tsx!',
        'src/document.tsx!',
        'src/client-setup.ts!',
        'src/**/*.css.ts!',
        'vite.config.ts',
      ],

      // Shared fixtures beside the tests, as in `@lib/effects`.
      project: ['src/**/*.{ts,tsx}!', '!src/**/__tests__/**!'],

      // Listed directly as a hint for Vite's dep scanner, which misses
      // the transitive import from generated `.css.ts` modules.
      ignoreDependencies: ['@vanilla-extract/dynamic'],

      // `@solidjs/start` reads app.tsx from cwd, which points at the
      // workspace root when knip runs holistically.
      vite: false,
    },
    'packages/app/gallery': {
      // On Solid 2: its build makes the entries, from the app, the
      // document around it and what runs before it hydrates.
      entry: [
        'src/routes/**/*.tsx!',
        'src/app.tsx!',
        'src/document.tsx!',
        'src/client-setup.ts!',

        // Its own bundle, built and registered separately from the app.
        'src/service-worker/index.ts!',
        'src/**/*.css.ts!',
        'vite.config.ts',
      ],
      project: ['src/**/*.{ts,tsx}!'],
      ignoreDependencies: ['@vanilla-extract/dynamic'],
      vite: false,
    },
    'packages/app/qr-kit': {
      // Same shape as the icon editor, plus the decoder and service workers.
      entry: [
        'src/routes/**/*.tsx!',
        'src/app.tsx!',
        'src/document.tsx!',
        'src/client-setup.ts!',

        // Imported with a `?worker` query; the query suffix hides the
        // specifier from knip's resolver.
        'src/decoder-worker/index.ts!',

        // Its own bundle, built and registered separately from the app.
        'src/service-worker/index.ts!',
        'src/**/*.css.ts!',
        'vite.config.ts',
      ],
      project: ['src/**/*.{ts,tsx}!'],
      ignoreDependencies: ['@vanilla-extract/dynamic'],
      vite: false,
    },
    'packages/app/beam': {
      // Same shape as the QR reader: file routes, entries, and the p2p
      // and service workers.
      entry: [
        'src/routes/**/*.tsx!',
        'src/app.tsx!',
        'src/document.tsx!',
        'src/client-setup.ts!',

        // Imported as `../worker/index?worker`; the query suffix hides
        // the specifier from knip's resolver.
        'src/worker/index.ts!',

        // Its own bundle, built and registered separately from the app.
        'src/service-worker/index.ts!',
        'src/**/*.css.ts!',
        'vite.config.ts',
      ],

      // Shared fixtures beside the tests, as in `@lib/effects`.
      project: ['src/**/*.{ts,tsx}!', '!src/**/__tests__/**!'],
      ignoreDependencies: ['@vanilla-extract/dynamic'],
      vite: false,
    },
    'packages/lib/solid-compat': {
      // Shared fixtures beside the tests, as in `@lib/effects`.
      project: ['src/**/*.{ts,tsx}!', '!src/**/__tests__/**!'],
      ignoreDependencies: [
        // Never imported in source. In server builds SolidStart rewrites
        // `file-routes.tsx`'s `lazy` import to `@solidjs/start/server`,
        // which then has to resolve from this package.
        '@solidjs/start',
      ],
    },
    'packages/lib/ui': {
      entry: [
        // `_internal/*` primitives (e.g. floating-ui and its behavior
        // utilities) are a deliberate private API: fully built and
        // tested, but not yet wired to a public consumer
        // (Tooltip/Popover) or the `@lib/ui` barrel. Treat them as
        // entries so their staged exports aren't flagged.
        'src/components/_internal/**/*.{ts,tsx}!',
      ],
      project: ['src/**/*.{ts,tsx}'],
      ignoreDependencies: [
        // `--production` walks @lib/ui transitively via @app/main, but
        // dep checks are per-workspace and the built-in vanilla-extract
        // plugin only auto-credits `@vanilla-extract/css`. Spell the
        // dynamic counterpart out so production mode doesn't see it as
        // unused. Imported at runtime by `progress.tsx` for
        // `assignInlineVars`.
        '@vanilla-extract/dynamic',
      ],
    },
    'crates/qr-code': {
      // The build script shells out to `wasm-bindgen` (the CLI) to
      // generate JS glue; it's provided by the nix devShell, not pnpm.
      ignoreBinaries: ['wasm-bindgen'],
    },
    'packages/dev/gitignore': {
      // Shared test fixtures live beside the tests. They aren't named
      // `*.test.ts`, so exclude them from production analysis explicitly.
      project: ['src/**/*.ts!', '!src/__tests__/**!'],
    },
    'packages/lib/effects': {
      // Same as `@dev/gitignore`: shared fixtures beside the tests.
      project: ['src/**/*.ts!', '!src/**/__tests__/**!'],
    },
    'packages/lib/runtime-config': {
      // Same again: the test half of its `#effects` self-import.
      project: ['src/**/*.ts!', '!src/**/__tests__/**!'],
    },
    'packages/lib/theme': {
      // As in `@lib/runtime-config`.
      project: ['src/**/*.{ts,tsx}!', '!src/**/__tests__/**!'],
    },
    'packages/app/settings': {
      // As in `@lib/runtime-config`.
      project: ['src/**/*.{ts,tsx}!', '!src/**/__tests__/**!'],
    },
    'packages/lib/shell': {
      // The two halves of its `#testing` self-import.
      project: ['src/**/*.{ts,tsx}!', '!src/**/__tests__/**!'],
    },
    'packages/lib/holz-idb-backend': {
      // Test tooling beside the database code: only tests import these.
      project: ['src/**/*.ts!', '!src/database/testing.ts!'],
    },
    'packages/dev/vitest-config': {
      // Deps the shared preset pulls in by side effect rather than by a
      // named import, so knip can't see them: the browser-mode runtime and
      // the icon data `unplugin-icons` resolves at runtime.
      ignoreDependencies: [
        '@vitest/browser',
        '@iconify/json',

        // Solid 2's testing library, router and meta. Packages that run
        // on both Solid versions import them by name, and `resolveSolid2`
        // points them at these copies.
        '@solidjs/testing-library',
        '@solidjs/router',
        '@solidjs/meta',
      ],
    },
  },
};

export default config;
