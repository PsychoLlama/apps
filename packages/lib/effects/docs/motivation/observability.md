# Observability

What an application's [resources](./ownership.md) are doing, and why, should be possible to see.

## Problems

- A resource is created, held, and torn down out of sight. When something goes wrong, there is no record of what led to it.
- The questions worth asking span the whole application: when a resource was created, what caused it, how long it took, how long it lived, when an [action](./actions.md) fired.
- A design that scatters this across its parts makes it expensive to collect later.

## Constraints

- Tracing is out of scope for now. Nothing is built to observe resources.

## Goals

- The design does not rule tracing out. Adding it later is an addition, not a restructuring.
- The history of a resource and its dependencies can be told as one trace.
