# Solid 2 Migration Cleanup

What to delete or fix once every package is on Solid 2. One sentence each.

## Build

- `substrate()`: drop the `solidVersion` option, the Solid 1 compiler (`solid()`, `vite-plugin-solid`) and the `Solid1Options`/`Solid2Options` split.
- `substrate()`: drop the Babel pass that erases overload signatures (`@dev/babel-plugin-erase-overload-signatures`) once Solid 2's refresh handles them or components stop using them.
- `substrate()`: drop SolidStart (`solidStart()`, `@solidjs/start`, `Solid1AppOptions`), leaving start mode (`solid2Start()`) as the only way an app builds.
- `substrate()`: drop `appSolid2`'s `dedupe` of `@solidjs/router` and `@solidjs/meta` once no library depends on their Solid 1 releases.
- Prerender errors: revisit how a page that errors fails the build (`@dev/vite-plugin-prerender`'s `watchErrors`, `watchSolid2Errors`, `productionErrorBoundary: false`, and the server-side rethrow in `@lib/effects-next`'s `ErrorBoundary`), since Solid 2's plugin has its own error handling that may make some of it obsolete.
- `substrate()`: drop the `solid2` export condition (`SOLID_2_CONDITION`, `solid2Condition`) once nothing exports under it.
- `.github/renovate.json`: remove `"enabled": false`, which pauses Renovate so its lockfile changes stop conflicting with migration branches.
- `pnpm-workspace.yaml`: fold the `solid2` catalog into the default one, remove the Solid 1 entries, and drop the `@1` from the `solid-js` and `@solidjs/router` overrides and the `@0` from `@solidjs/meta`'s.

## Tests

- `@dev/vitest-config`: delete the `unit-dual` and `browser-dual` presets and `resolveSolid2`, and move its Solid 2 dev dependencies to the packages that use them.
- `@dev/vitest-config`: drop the `solidVersion` parameter from `sharedConfig`, `unitConfig` and `browserConfig`, and turn Vitest's typecheck back on unconditionally.
- `@lib/ui`, `@lib/runtime-config`, `@lib/theme`, `@lib/shell` and `@app/settings`: go back to `@dev/vitest-config/unit` and `/browser` from the dual presets.
- `@lib/effects-next`: replace its standalone Vitest config with the shared presets.

## Types

- Delete `tsconfig.solid2.json` at the root and in each package (and `@lib/solid-compat`'s `src/v2/tsconfig.json`), moving `jsxImportSource: "@solidjs/web"` into `tsconfig.json`.
- Delete every `typecheck:solid2` script and the turbo task of the same name.
- `@dev/vite-plugin-substrate`: fold `types.solid2.d.ts` into `types.d.ts` and drop the `./types-solid2` export.

## Packages

- `@lib/solid-compat`: delete it, importing from `solid-js` and `@solidjs/web` directly.
- `batch` calls: delete them, since Solid 2 holds every write until its next flush.
- `@lib/ui`'s scroll area: fix the `STRICT_READ_UNTRACKED` warnings Solid 2 logs for reading `sizesX` and `sizesY` inside effect callbacks.
- `@lib/ui`'s floating root and tooltip: drop `name` from `TETHER_SLOT` and `HOLDER`, which is only there so the options type-check on Solid 1.
- `@lib/solid-compat/file-routes`: replace `FileRoutes` in each app with `@solidjs/router/fs`.
- `@lib/solid-compat/router`: write a plain `<a>` in place of `RouterLink`, and delete `StandaloneRouter` from the tests and gallery listings that wrap links in it.
- `@lib/ui`'s `native` link prop: revisit whether `Link` and `LinkButton` still need it, its scheme inference and its `rel="external"`, since router 2 already leaves `mailto:`, `tel:` and `sms:` alone and only same-origin `blob:` links need to opt out.
- `@lib/ui`'s `resolveRouterHref`: revisit whether links should keep dropping script-running `href`s, a guard that only stands in for what router 1's `<A>` did by accident.
- `@lib/effects-next` and `@lib/state-next`: rename over `@lib/effects` and `@lib/state`.
- `@lib/runtime-config`: delete `src/effects/v1`, fold `src/effects/v2` into `observe-option.ts` and its test, and drop the `#effects` imports.
- `@lib/theme`: delete `src/behavior/v1` and `v2`, importing `@lib/effects` and `@lib/state` directly in the behaviors and their tests, and drop the `#effects` imports.
- `@lib/theme`: delete `src/components/meta/v1`, move `v2`'s `Appearance` and `Prelude` up beside `ThemeMeta`, and drop the `#meta` imports.
- `@app/settings`'s log filter: disable Reset again while a reset is in flight, which it lost when `@lib/effects`'s `pending` had no counterpart on `@lib/effects-next`'s `useAction`; how an action reports that is still to be designed.
- `@app/settings`: delete `src/effects/v1` and `v2`, importing `@lib/effects` and `@lib/state` directly in the plans, their tests and the controls, and drop the `#effects` imports.
- `@lib/shell`: delete `src/__tests__/v1`, fold `v2`'s `Host` into the test that uses it, and drop the `#testing` import.
- `@lib/ui` and `@lib/shell` contexts: drop the `null` defaults and the `use*Context` assertions, leaning on Solid 2's default-less contexts, which throw on their own outside a provider.
- `@lib/classnames`: delete it, passing lists and maps to Solid 2's native `class` instead of `clx`.
- `@app/icon-editor`'s preview: put the `loading ? '' : svg()` ternary back on `innerHTML` once Solid compiles it to the same hydration ids on the server and in the browser (2.0.5 does not).
- `@app/icon-editor`'s route: go back to reading `useSearchParams`' params object once router 2 stops making a memo per key under the router on first read, which shifts hydration ids (2.0.1 does).
- `useAction` on `@lib/effects-next`: settle what a call returns. Every call returns a promise today, so each handler that only fires a command drops it with `void`.
- `@lib/effects-next`'s hooks and `isPending`: work out how they integrate. `isPending` reads `false` on a `useClientValue` accessor that is still waiting, so pages treat an `undefined` value as loading, and `useAction` reports nothing while a call is in flight.
- `@lib/effects-next`'s test controller: revisit a hold released while its work is still in flight. The release waits for that work, so `await using hold = effects.use($plan)` deadlocks when the test only lets the work finish after the scope ends; `@app/qr-kit`'s camera test releases by hand to get around it.
- `@app/qr-kit`'s generator and viewer: drop the draft's `generating` flag and the `$loadedResult` cell once `useAction` reports a pending call and its latest result, which is what they stand in for.
- Dev-mode warnings: fix what Solid 2 logs in each app's dev server and browser console, left until every app has moved.
