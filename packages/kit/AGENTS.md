Guidelines for each `@kit/*` package.

# General

- Product features that apps mount. No entry point, build, or deployment.
- Ships on its own: use `@app/*` instead.
- Generic, with no product opinions: use `@lib/*` instead.
- Never depend on `@app/*`. `@lib/*` never depends on `@kit/*`.
- 1 file per component.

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
