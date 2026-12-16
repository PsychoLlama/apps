---
description: Reference docs for `@lib/effects` — plans composed from plain-function tasks into cached, ref-counted effect graphs, plus their Solid bindings. Load when authoring or reviewing any plan, effect, or component that reads one, wiring `useValue`/`useClientValue`/`useAction`, or testing plans.
---

# Effects

- Entry points: `@lib/effects` (plans), `@lib/effects/solid` (bindings), `@lib/effects/testing` (tests).
- Name plans with a `$` prefix: `$connect`, `$appearance`. Values read from them drop it.

## Tasks & Plans

- `task(fn)`: Work that yields a value. `fn`'s one parameter is what the step before it yields; a first step takes none.
- A plan composes tasks and other plans. A plan with no input (`Plan<void, ...>`) is complete and can be held.
- `seq([a, b, c])`: Run steps in sequence, each receiving what the previous yields. Annotate inline arrows' parameters.
- `gather([a, b])`: Run branches side by side over the same input. Yields a tuple of their yields, in order.

## Outputs

- Return a value, or a promise of one. Downstream steps receive it settled.
- `withTeardown(value, teardown)`: A long-lived value with its teardown, e.g. a socket or a subscription. Downstream gets `value`.
- `reactive(accessor)`: State that changes on its own. Downstream gets the accessor; bindings read it reactively.
- A plan is `sync` when no task returns a promise or tears down with one. The mode is inferred from types.

## Lifetime & Caching

- Holding a plan runs it. Every holder of the same plan shares one run.
- Each step is cached by its plan and what its upstream yields, by identity. Same input, same output.
- A step runs once per life and never recomputes. Model change over time with `reactive` outputs.
- Releasing the last hold tears steps down, downstream first. Holding again starts fresh.

## Solid

- `<EffectsRoot>`: Wrap the app once at its root. Each root is an isolated cache of plans.
- `useValue($plan)`: Read a `sync` plan during render, on the server and client alike. Returns an accessor.
- `useClientValue($plan, initial?)`: Read a plan once the client mounts, without suspending. Returns an accessor reading `initial` (default `undefined`) until the value is in.
- `useAction($plan)`: Call a plan's output as a function from event handlers. Returns `[run, running]`: `run` returns nothing, `running` is a reactive boolean.
- Each hook holds its plan for the component's lifetime. Failures reach the nearest `ErrorBoundary`.
- Reading a plan only to hold it is fine: call `useValue` or `useClientValue` and ignore the result.

## Testing

- `createTestController()`: A fresh, isolated cache. Bind it with `await using` to release everything it held.
- `effects.run($plan)`: Hold the plan and return what it yields: the value of a `sync` plan, a promise for any other.
- `await using hold = effects.use($plan)`: Hold a plan for the enclosing scope. `hold()` returns what it yields, as `run` does. Work still in flight when the scope ends is torn down by the time `effects` is disposed.
- `effects.createRenderContext()`: A root component to render under in place of `<EffectsRoot>`.
- `effects.replace($plan, $standIn)`: Put a fake in a plan's place for everything that depends on it. Replace before running.
