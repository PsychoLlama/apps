Layout for `@app/qr-kit`. Where this disagrees with `packages/app/AGENTS.md`
on components, state, or routes, this file wins.

# Source root

- Framework entries (`app.tsx`, `document.tsx`, `client-setup.ts`),
  `config.ts`, `constants.ts`,
  and directories. No other loose files.
- A root directory names a different kind of thing, not a feature:
  `routes/`, `branding/`, `layout/` (shared page chrome), `features/`, and
  one directory per worker (`service-worker/`, `decoder-worker/`).
- Workers stay at the root. Each has its own global scope, tsconfig, and
  bundle.

# Features

- Everything else lives in `src/features/<feature>/`: components, plans,
  stores, browser API wrappers, and their tests.
- Name a feature for its purpose, not for the route that mounts it.
- Name a file for its concept, not its role. No `state.ts`, `effects.ts`,
  or `utils.ts`. A store, its commands, and the plans over it share one
  module.
- Nest. A sub-concept with three or more files gets its own directory
  (`scanner/camera/`, `viewer/qr-image/`).
- No barrels. Import the module that defines the thing.
- Features may import each other in one direction only. Today: scanner and
  generator depend on viewer, history, and decoder; scanner also on
  preferences; history on viewer and decoder; viewer on decoder.

# Routes

- A feature with a page exports it from `page.tsx`.
- `routes/*.tsx` only imports a page and default-exports it.
