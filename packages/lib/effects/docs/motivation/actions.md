# Actions

An action is something a user does to a [resource](./ownership.md).

## Problems

- An action sits at the end of a chain. The resource it acts on needs another, which needs another still.
- An action that keeps its own reference goes stale. The resource is replaced and the control still points at the old one.

## Goals

- An action acts on the same resource the rest of the application sees at the moment it runs.
- An action can be obtained before its resources are ready. Whether they resolve at once is not the caller's concern.
