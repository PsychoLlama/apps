# Nodes

A node is one position in a [graph](./graphs.md). Nodes come in kinds, and each kind has rules of its own, which is what lets [different work be shared differently](../motivation/shared-work.md).

## Kinds

- A [resource](./resources.md) is one kind of node.
- Gathering several nodes into one value is another kind. It is not expressed as a definition applied to an input.
- A graph does not assume one shape for every node.
- A kind can be added without changing the kinds that exist.

## What a kind decides

- Each kind states what identifies its nodes.
- Each kind states what its nodes depend on.
- A node's kind is visible to anything [observing](./graphs.md) the graph.

## What every node shares

- Every node has dependencies and a [lifetime](./lifetimes.md), whatever its kind.
- What is said of holds, teardown, and [failures](./failures.md) for resources holds for every node.
