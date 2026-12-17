Guidelines for each `@kit/*` package.

# General

- Product features that apps mount. No entry point, build, or deployment.
- Ships on its own: use `@app/*` instead.
- Generic, with no product opinions: use `@lib/*` instead.
- Never depend on `@app/*`. `@lib/*` never depends on `@kit/*`.

# Source root

- A kit is one feature, so `src/` follows the rules for a feature directory
  in `packages/app/AGENTS.md`. There's no `features/` inside it.
- Files that serve the whole kit sit at the root. A concept within it gets
  a directory, e.g. `@kit/settings` has one per setting.

# Exports

- `package.json` names every module a consumer may import.
- `src/index.ts` is the one barrel allowed. Use it when consumers pick from
  several small pieces, as with `@kit/settings` and `@kit/shell`.

# Pages

- Export a page from `page.tsx`, by name. A frame shared by several goes in
  `layout.tsx`.
- Package exports: `./page`, `./layout`, or `./<concept>/page`.
- The host app mounts them from its own `src/routes/`. A kit has no
  `routes/`.

# Config

- Under `src/config.ts`.
- Exports `@lib/runtime-config` flags and settings.
- Package export: `./config`.
