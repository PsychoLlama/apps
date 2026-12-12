# Spec

The entities this library is built from, how they relate, and how they behave. The [motivation](../motivation/README.md) says why.

## Pages

- [Nodes](./nodes.md): the kinds of thing a graph holds, and what each kind decides.
- [Resources](./resources.md): definitions, inputs, identity, and dependencies.
- [State](./state.md): the layer above resources that holds what changes over time.
- [Lifetimes](./lifetimes.md): holds, teardown, and the order teardown runs in.
- [Graphs](./graphs.md): the graph that owns live resources, and the controllers that reach it.
- [Actions](./actions.md): handles obtained ahead of time and resolved when invoked.
- [Failures](./failures.md): where a failure travels and who sees it.
- [Rendering](./rendering.md): immediate resources, and what the prerender shares with the browser.
