# Ownership

State and effects belong to the application, but UI frameworks hand them to components. A resource is anything the application needs that outlives a single expression: a piece of state, a worker, a platform handle.

## Problems

- A component that creates state owns it by accident. The state describes the domain; the component is only where it was first needed.
- A second reader forces the state up the tree to a common ancestor. The ancestor has no interest in it and holds it only because both readers can reach it there.
- Effects take the same path. A worker needed by several parts of a page is hoisted to an arbitrary point above them all.
- Everything below that point assumes the resource exists. The assumption is a convention, and nothing checks it.
- Where the convention breaks, a reader finds nothing, or finds a resource that exists but is not ready yet.
- Every route to the same screen has to set the resource up the same way. Setup written twice drifts apart.

## Goals

- A [consumer](./consumers.md) names the resource it needs. Where the resource lives and how it is made are not its concern.
- A resource is set up in exactly one way, whichever path the application took to need it.
- Needing a resource is enough to have it. Nothing has to be arranged elsewhere in the application first.
- Readiness is never assumed. A consumer has a ready resource or knows it is waiting for one.
