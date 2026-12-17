What's particular to `@app/gallery`. The shared layout is in
`packages/app/AGENTS.md`.

# Features

- Features don't import each other.
- To add a package or write a listing, load the `gallery-reference` skill.

# Routes

- `lib-*.tsx` routes pass their package's manifest to `ManifestPage`,
  which is why they do more than re-export a page. Importing the listings
  there keeps each package's in its own route's chunk.
