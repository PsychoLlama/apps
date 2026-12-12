# Failures

No failure is silent, and the application decides what to do with one.

## Problems

- A silent failure is the worst outcome: something is asked for and nothing happens. Even a generic report is better.
- A failure that lands outside the code that asked is hard to bring back to it.
- One generic report is not always enough. Some failures deserve a specific response, close to where they matter.
- Every kind of [consumer](./consumers.md) needs to see failures. A headless consumer has no UI to show one in, and needs to know just as much.
- A shared [resource](./ownership.md) fails once, but many consumers were relying on it.
- A failed teardown means something is broken and state may be corrupted, yet it happens just as its consumers leave.

## Goals

- Every failure reaches a consumer that can respond to it. Ignoring one is a deliberate act.
- The application chooses the response. The library gives it the means.
- The failure of a shared resource reaches every consumer of it.
