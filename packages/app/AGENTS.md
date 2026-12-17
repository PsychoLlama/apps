Guidelines for each `@app/*` package.

`@app/gallery` and `@app/main` still use an older layout, with
`src/components/` and `src/state/`. Follow what's there until they move.

# Source root

- Framework entries (`app.tsx`, `document.tsx`, `client-setup.ts`),
  `config.ts`, `constants.ts`, and directories. No other loose files.
- A root directory names a different kind of thing, not a feature:
  `routes/`, `branding/`, `layout/` (shared page chrome), `features/`, and
  one directory per worker (`service-worker/`, `<name>-worker/`).
- Workers stay at the root. Each has its own global scope, tsconfig, and
  bundle.

# Features

- Everything else lives in `src/features/<feature>/`: components, plans,
  stores, browser API wrappers, and their tests.
- 1 file per component.
- Name a feature for its purpose, not for the route that mounts it.
- Name a file for its concept, not its role. No `state.ts`, `effects.ts`,
  or `utils.ts`.
- A store, its commands, and the plans over it share one module.
- Don't name a component's file after the module beside it: `./feed`
  resolves to `feed.ts` over `feed.tsx`.
- Nest. A sub-concept with three or more files gets its own directory.
- No barrels. Import the module that defines the thing.
- Features may import each other in one direction only. Each app's
  `AGENTS.md` records which.
- To break a cycle, have the lower feature publish a command and the higher
  one follow it with `defineExtension`.

# Routes

- Under `src/routes/*.tsx`.
- A feature with a page exports it from `page.tsx`.
- A route only imports a page and default-exports it.

# State

- Uses `@lib/state` and `@lib/effects`.
- State that outlives its page is held at the app root by a component that
  renders nothing, such as `*-session.tsx`.

# Config

- Under `src/config.ts`.
- Exports `@lib/runtime-config` flags and settings.
- Package export: `./config`.

# Constants

- Under `src/constants.ts`.
- Exports plain data.
- Package export: `./constants`.
