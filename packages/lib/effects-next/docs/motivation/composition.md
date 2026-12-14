# Composition

Features built for one application should be usable inside another.

## Problems

- Small components compose; whole features do not. A feature assumes how its states are reached, which [resources](./ownership.md) exist, and what was set up ahead of it.
- Those dependencies are silent. A piece lifted out from under the tree that provisioned it breaks.
- A capability one application has is out of reach of another that needs it, short of sending the user away and back.

## Goals

- Using a resource requires it. The dependency is an explicit edge, not an arrangement made elsewhere.
- A feature is reusable at two levels: with its UI, or beneath it with a UI of the host's own.
- Reuse carries the feature's accumulated error handling and fixes. Nothing is rewritten.
- The boundary is stable. Changing a feature does not silently break the applications that embed it.
