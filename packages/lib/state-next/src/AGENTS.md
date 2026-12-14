## Guidance

- `index.ts` is the only public API. All exports go through it. Imported as `@lib/state-next`.
- State is `@lib/effects-next` plans. A plan that produces a cell or store is a target; commands and extensions write targets, and live as long as something holds them.
- Reads are read-only everywhere. A commit is given each target with its setter: `[read, write]` for a cell, `[store, write]` for a store. The task that made a cell with `createCell` also keeps its setter.
- Solid applies writes at the next flush. A read after a write still gives the old value; a setter's updater or draft sees the writes made before it.
- Brands are type-only: `Cell` and `Store` carry phantom symbols. Only `createCell` and `defineStore` mint them, and each files its setter so commits can recover it.
- Reactivity is Solid's. Nothing here adds its own, and nothing batches: Solid already applies an event's writes together.

## Authoring Stores

- Every store-state interface and every field gets a doc comment. Same for any types the state references (status unions, entity shapes, etc).
- Doc comments describe the role of the value, not its TypeScript type. One sentence is usually enough.

## Authoring Topics

- Topics stay internal. Commands are the public topics; exporting one makes it the feature's outbound contract for other features' extensions.
