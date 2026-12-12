# Failures

No failure is silent, and the application decides how one looks.

## Problems

- A silent failure is the worst outcome: a button is pressed and nothing happens. Even a generic message is better.
- A failure that lands outside rendering is hard to bring back to the UI.
- One generic message is not always enough. "Cannot reach the relay" says more than "something went wrong", and a failed request may belong in a toast or beside a form field.
- A shared [resource](./ownership.md) fails once, but many [consumers](./consumers.md) were relying on it.
- A failed teardown means something is broken and state may be corrupted, yet it happens just as its consumers leave.

## Goals

- Every failure reaches somewhere it can be shown. Ignoring one is a deliberate act.
- The application chooses how a failure looks. The library gives it the means.
- The failure of a shared resource reaches every consumer of it.
