# Shared Work

The same request reaches the same [resource](./ownership.md), however the application got there.

## Problems

- [Consumers](./consumers.md) that need the same thing each do the work, or coordinate among themselves over who does.
- A consumer that arrives while the work is in flight has to know that, and handle it.
- A resource can be reached by many paths. A consumer that has to know the path is coupled to the application's history.
- Not all work is identified the same way. Forcing one rule of identity onto everything leaves some work that cannot be shared.

## Goals

- A resource is identified by what makes it and what it is made from. The same inputs give the same resource, as with a derivation in a content-addressed build.
- Asking for a resource finds it if it exists, joins it if it is in flight, and starts it otherwise.
- A consumer knows only the part it cares about, never the whole chain that produced it.
- New kinds of work can join later without reshaping the kinds already there.
