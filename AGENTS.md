## Stack

- pnpm
- turbo
- SolidStart (SSG)
- Vanilla Extract
- Unplugin Icons
- Wrangler/CF Workers

## Layout

- Packages live at `packages/{app,kit,lib,dev}/<name>` and publish as `@<tier>/<name>`.
  - `@app/*` — shipped apps.
  - `@kit/*` — product features shared between apps. Not shipped alone.
  - `@lib/*` — shared libraries.
  - `@dev/*` — internal tooling.
- To discover packages: `jq -r '[.name, .description] | @tsv' packages/*/*/package.json`
- Rust crates live flat at `crates/<name>` (no tiers).
- Crates with wasm/napi bridges carry a `package.json` following the name `@crate/<name>`, both as a Cargo member and pnpm workspace package.

## Dev

- Validate with `pnpm check:affected`.
- Tasks are defined in `turbo.json` and dispatch to `package.json` scripts at the root and under `packages/**`.
- Apps use file-based routing (`src/routes/**`).

## Solid 2 Migration

- Packages move to Solid 2 gradually. Some run on both versions at once.
- `docs/solid-2.md` lists everything to delete or fix once every package is on Solid 2.
- Keep it accurate: add, update, or remove its entries in the same change that adds, changes, or removes migration scaffolding.

## Dependencies

- Cross-package refs use `"workspace:*"`.
- Versions for deps used by more than one package live in the `catalog:` block of `pnpm-workspace.yaml`. Reference them as `"catalog:"`.

## UI Components

- For reference docs, load the `ui-reference` skill.
- Import from `@lib/ui`.
- Prefer semantic elements via the `as` prop (`p`, `main`, `footer`, etc). Avoid `div`.
- Design mobile-first. Use `breakpoint` tokens in `@media` blocks for responsive overrides.
- Avoid needless wrapper elements.

## Design System

- For reference docs, load the `design-reference` skill.
- Import tokens from `@lib/design`. NEVER hard-code colors, spacing, radius, shadows, motion, or typography values.
- Avoid needless CSS reset rules. We use `the-new-css-reset`. It is thorough.

## Icons

- Import SVG icon components from `virtual:icons/mdi/*`.
- Prefer material design icons.

## Testing

- Co-locate tests. Example: `foo.ts` and `__tests__/foo.test.ts`.

## Doc Comments

- Default to JSDoc (`/** … */`) on modules, exported types, and exported fields. Consumers read it as intrinsic documentation — it belongs to the API.
- Drop to plain `//` comments when the note is an internal aside (implementation context, a nearby warning) that shouldn't leak into tooling surfaces like hover popups or generated docs.
- Lean brief. A good doc comment answers "what is this and when would I reach for it?" — not "how does it work line by line."
