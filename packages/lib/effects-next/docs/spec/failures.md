# Failures

A failure travels from the [resource](./resources.md) that failed to every [consumer](../motivation/consumers.md) that reads it. This is how [no failure goes unseen](../motivation/failures.md).

## Production

- A resource that fails to be produced fails every resource that depends on it.
- The failure reaches every consumer that reads the failed resource, or reads one that depends on it.
- Holding a resource is not reading it. A consumer that holds one only to keep it alive is not given its failure.
- One failure is not deduplicated across consumers. Ten readers each receive it.

## Delivery

- Every [controller](./graphs.md) delivers failures to its consumers. None drops them.
- A controller delivers a failure in the form its kind of consumer handles.
- In a component tree, a reader's failure goes to its nearest error boundary. Ten readers under ten boundaries show ten errors.

## Teardown

- A failed [teardown](./lifetimes.md) is reported. It is never dropped.
- Suppressing a teardown failure is something the application does on purpose.
- A teardown failure goes to the consumer whose release caused it, read or not. Nothing reads a resource that is gone.
- In a component tree, it goes to the nearest error boundary still mounted above where that consumer was.
- With no boundary left, it goes to whoever made the controller. Where nobody collects them, it is thrown: it fails a prerender, and is an uncaught error in the browser.
