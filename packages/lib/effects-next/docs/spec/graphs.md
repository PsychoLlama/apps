# Graphs

A graph owns every live [node](./nodes.md) and the dependency edges between them. A controller is how one kind of [consumer](../motivation/consumers.md) reaches a graph.

## Graphs

- A graph is where identity is decided. Two requests name the same [resource](./resources.md) only within one graph.
- A graph is private. Nothing outside the library operates on one directly.

## Controllers

- A controller is the public interface to a graph.
- Each kind of consumer has its own controller: components, headless code, tests.
- A controller offers only the operations that are correct for its kind of consumer.
- Controllers on the same graph share its resources.

## Instances

- A running client application has one graph.
- Each prerender has a graph of its own. Nothing carries from one render into the next.
- Each test has a graph of its own.

## Observation

- Every change to a node passes through its graph: starting, finishing, failing, being held, being released, tearing down.
- Every change is attributable to what caused it: the consumer, [action](./actions.md), or node that asked.
- Observation itself is not specified. These rules keep [tracing](../motivation/observability.md) possible to add.

## Substitution

- A testing controller can replace a definition with a stand-in.
- Every resource that depends on the replaced definition gets the stand-in instead.
