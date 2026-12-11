# Dynamic Pre-rendered Shells

How to serve a dynamic route — `<route>/:<param>` — from a single static shell
on Cloudflare's asset host. Applies to any route whose param is client-only
(e.g. a live handle that exists only after hydration) but whose first paint is
param-independent.

Example: `@app/beam` serves `/group/:id` from `/_dynamic/group/[id].html`.

## The problem

- CF static assets match literal paths only. There's no `[param]` filename
  routing: a `group/[id].html` asset is served at `/group/[id]` and nowhere
  else.
- The param exists only client-side, so no per-value page can be prerendered.
- Cold-loading `<route>/<value>` with no matching asset falls through to the
  404 shell; the client then hydrates the real route against 404 markup →
  hydration error.

## The shape

One prerendered shell, served for every value via a **200 rewrite** (not a
redirect — keeps the value in the URL for the client router).

It's automatic. Any page route with a param gets all three pieces from
`@dev/vite-plugin-prerender`, with nothing to configure:

1. **Render the shell** at `<route>/[<param>]`. `[<param>]` is a sentinel
   value: the page renders with the param set to its own name in brackets.
2. **Write the HTML** to `/_dynamic<route>/[<param>].html`.
3. **Rewrite** `<route>/:<param>` to `/_dynamic<route>/%5B<param>%5D` with a
   200, through the redirects plugin, so the service worker replays it
   offline too.

The one thing the plugin can't check is the premise: the page's first paint
must not depend on the param. A page that renders the value during SSR
ships `[<param>]` in its HTML and hydrates against it.

## The circular-redirect pitfall

CF normalizes a rewrite **target** by stripping trailing `/index` and `.html`
_before_ its loop check. Three consequences:

- **Target must be extensionless** (`/_dynamic<route>/[<param>]`, not
  `.html`). Name the `.html` and CF strips it, 307s to the bare path → the
  value drops out of the URL.
- **Target must be percent-encoded.** A raw `[<param>]` target gets the same
  307, to its encoded form.
- **Target must not match the source pattern.** A shell left at
  `<route>/[<param>]` matches `<route>/:<param>` → CF rejects the whole rule as
  an infinite loop. The `/_dynamic` prefix is what step 2 buys: source patterns
  are anchored at the root, so no app route can match it.
