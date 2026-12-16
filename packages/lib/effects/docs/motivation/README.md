# Motivation

Why this library exists: the problems it answers, the goals a solution has to meet, and the constraints it works under.

## Pages

- [Ownership](./ownership.md): state and effects belong to the application, not to whichever component needed them first.
- [Consumers](./consumers.md): components are one kind of consumer among several.
- [State](./state.md): state is a specialization of effects, with a vocabulary of its own.
- [Lifetimes](./lifetimes.md): a resource lives as long as it is needed, and no longer.
- [Shared Work](./shared-work.md): the same request reaches the same resource, however the application got there.
- [Composition](./composition.md): features built for one application are usable inside another.
- [Actions](./actions.md): what a user does acts on what the rest of the application sees.
- [Failures](./failures.md): no failure goes unseen by the code relying on it, and the application decides what to do with one.
- [Observability](./observability.md): what resources are doing, and why, should be possible to see.
- [Rendering](./rendering.md): pages are prerendered, and the browser derives what the prerender derived.
