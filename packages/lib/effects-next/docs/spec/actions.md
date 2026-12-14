# Actions

An [action](../motivation/actions.md) is a handle a [consumer](../motivation/consumers.md) obtains ahead of time and invokes later.

## Resolution

- An action names the [resources](./resources.md) it acts on, as a definition names its dependencies.
- The handle exists before those resources are ready.
- Invoking the action resolves its resources at that moment.
- The resources it resolves are the ones any other consumer would reach at that moment.
- An action never keeps a resource from an earlier invocation.
