# Lifetimes

A [resource](./ownership.md) lives as long as some [consumer](./consumers.md) needs it, and no longer.

## Problems

- A resource tied to one component ends with it, though others still need it.
- Moving between two screens that need the same worker tears it down and builds it again.
- A resource tied to nothing lives forever. Workers and device streams linger after the application has moved on.
- Some state has setup of its own: restoring from storage, subscribing to a channel. State management built on a single owner cannot describe that lifetime once it is shared.
- Not everything closes at once. Teardown can take time, and it can fail.
- Teardown order sometimes matters. Polling on a platform handle has to stop before the handle closes.

## Goals

- Lifetime follows need, as reference counting does. The first consumer brings a resource to life and the last one leaving ends it.
- A resource survives being handed from one consumer to the next.
- Teardown is allowed to be asynchronous.
- Whatever depends on a resource is torn down before it.
