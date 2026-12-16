# Consumers

A consumer is any code that needs a [resource](./ownership.md). Components are one kind; much of an application is not UI at all.

## Problems

- Platform events, background work, and service workers run without a component tree.
- When resources belong to components, headless code cannot reach them and grows a second path to the same thing.
- The two paths share requirements and error handling. They are not alike by coincidence; they are one thing written twice.
- Testing a resource through components means rendering UI to reach logic that has none.

## Goals

- Every kind of consumer reaches the same resources through the same setup.
- Each kind of consumer gets an interface shaped to how it works, one that makes correct use the easy path.
- A resource can be tested without a component tree.
- A test can stand in for a platform capability, to simulate its failures or supply a fake.
