# State

[State](../motivation/state.md) is a layer above [resources](./resources.md) that holds what changes over time.

## Layering

- A piece of state is a resource. Everything said of resources holds for it: identity, holds, teardown.
- State is described in its own vocabulary, which produces definitions.
- The state layer depends on resources. Resources do not depend on it.

## Reactivity

- The state layer is coupled to the UI framework. Its reactivity is Solid's.
- The value a piece of state produces is one of Solid's reactive primitives.
- The state layer adds no reactivity of its own.
