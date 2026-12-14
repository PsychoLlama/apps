# State

State is a specialization of effects. It shares how they are shared and how long they live, and differs in how it is described and used.

## Problems

- State is shared across an application and should not outlive the part that needs it. That is the [lifetime](./lifetimes.md) of any other [resource](./ownership.md).
- State is still not the same thing as an effect. Describing it in the vocabulary of effects fits poorly.

## Constraints

- Reactive state is a UI concern. It exists so that the UI can follow it.
- The UI framework, Solid, already provides reactivity. A second signal system would be a mistake.

## Goals

- State is built on top of effects, not beside them. What effects guarantee, state inherits.
- Effects are described in one place and state in another. Each has a vocabulary of its own.
- State may be coupled to the UI framework. The rest of the library has less reason to be.
