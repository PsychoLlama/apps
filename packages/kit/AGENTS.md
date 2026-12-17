Guidelines for each `@kit/*` package.

# General

- Product features that apps mount. No entry point, build, or deployment.
- Ships on its own: use `@app/*` instead.
- Generic, with no product opinions: use `@lib/*` instead.
- Never depend on `@app/*`. `@lib/*` never depends on `@kit/*`.
- 1 file per component.

# Routes

- Under `src/routes/*.tsx`. Optional: only for kits that own whole pages.
- Package export: `./routes/*`.
- The host app mounts them from its own `src/routes/`.

# Components

- Under `src/components/*`.
- Package export: `./components`.
- Consumes `src/state/` and `src/effects/`.

# State

- Under `src/state/*`.
- Uses `@lib/state`.

# Effects

- Under `src/effects/*`.
- Uses `@lib/effects`.

# Config

- Under `src/config.ts`.
- Exports `@lib/runtime-config` flags and settings.
- Package export: `./config`.
