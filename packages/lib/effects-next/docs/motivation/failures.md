# Failures

No failure goes unseen by the code relying on it, and the application decides what to do with one.

## Problems

- A silent failure is the worst outcome: something is asked for and nothing happens. Even a generic report is better.
- A failure that lands outside the code that asked is hard to bring back to it.
- One generic report is not always enough. Some failures deserve a specific response, close to where they matter.
- Every kind of [consumer](./consumers.md) needs to see failures. A headless consumer has no UI to show one in, and needs to know just as much.
- A shared [resource](./ownership.md) fails once, but many consumers were relying on it.
- A failed teardown means something is broken and state may be corrupted, yet it happens just as its consumers leave.
- Not every consumer relies on what a resource produces. One that only keeps it alive is the wrong place to show its failure, and would take down more of the application than the failure touches.

## Goals

- Every failure reaches the consumers that use what failed. Ignoring one is a deliberate act.
- A failure nobody uses the result of interrupts nobody.
- The application chooses the response. The library gives it the means.
- The failure of a shared resource reaches every consumer that uses it.
- A failed teardown always reaches someone. There is no result to use, so nothing else would bring it to light.
