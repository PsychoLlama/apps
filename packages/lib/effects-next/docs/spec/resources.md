# Resources

A [resource](../motivation/ownership.md) is one definition applied to one input, and one kind of [node](./nodes.md). Its identity is that pair, which is what lets [work be shared](../motivation/shared-work.md).

## Definitions

- A definition describes how to produce a resource from an input.
- An effect is written as a definition. [State](./state.md) is a layer above that produces definitions.
- A definition is identified by reference. Two definitions that read the same are still two.
- A definition may take no input.

## Identity

- A resource is identified by its definition and its input together.
- Two requests naming the same definition and input name the same resource.
- One definition applied to two inputs is two resources.
- A [consumer](../motivation/consumers.md) holding a definition and an input can reach the resource. It need not know who else asked, or by which path.

## Dependencies

- A definition names the resources it needs. Each one is a dependency.
- The value a dependency produces may be the input to another resource.
- Dependencies are the only way one resource reaches another. Nothing is provided ambiently.
- Requesting a resource requests its dependencies.

## Requests

- A request for a resource that exists returns it.
- A request for a resource still being produced joins it.
- A request for a resource that does not exist starts it, dependencies first.
- A resource is produced once in its [lifetime](./lifetimes.md). Change over time belongs to the value it produces.
