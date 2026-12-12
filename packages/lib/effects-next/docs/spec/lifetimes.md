# Lifetimes

A [resource](./resources.md) lives while something holds it. This is the mechanism behind [lifetimes that follow need](../motivation/lifetimes.md).

## Holds

- A hold is one claim on one resource.
- A [consumer](../motivation/consumers.md) holds each resource it needs, for as long as it needs it.
- A resource holds each of its dependencies for as long as it lives.
- A resource lives while at least one hold on it remains.

## Teardown

- Releasing the last hold on a resource tears it down.
- A resource is torn down before its dependencies.
- Teardown may be asynchronous. A dependency's teardown waits for the teardown of everything that depended on it.
- A resource requested while it is tearing down starts once teardown has finished. Two lifetimes of one resource never overlap.
- A resource requested after teardown is produced afresh.

## Handoff

- A resource released by one consumer and held by another within the same navigation is not torn down.
- TODO: A view that animates out reads a resource after releasing its hold. Keeping that view intact falls to the component [controller](./graphs.md), using whatever Solid provides; the integration point is unknown.
