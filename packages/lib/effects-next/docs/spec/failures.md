# Failures

A failure travels from the [resource](./resources.md) that failed to every [consumer](../motivation/consumers.md) relying on it. This is how [no failure stays silent](../motivation/failures.md).

## Production

- A resource that fails to be produced fails every resource that depends on it.
- The failure reaches every consumer holding the failed resource, or holding one that depends on it.
- In a component tree, a consumer's failure goes to its nearest error boundary.
- Ten consumers under ten boundaries show ten errors. One failure is not deduplicated across boundaries.

## Teardown

- A failed [teardown](./lifetimes.md) is reported. It is never dropped.
- Suppressing a teardown failure is something the application does on purpose.
- TODO: A teardown failure lands after the consumers that held the resource are gone. Where it is shown is undecided.
