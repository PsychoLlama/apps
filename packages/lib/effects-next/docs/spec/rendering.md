# Rendering

How [resources](./resources.md) behave across the prerender and the browser, under the [rendering constraints](../motivation/rendering.md).

## Immediacy

- A resource whose production finishes immediately is available immediately. It is never deferred.
- Such a resource can be read during render, in the prerender and the browser alike.

## Prerender

- No resource value is carried from the prerender to the browser.
- The browser produces its own resources from the same definitions.
- A value that differs between the two surfaces as a hydration error.
- TODO: A resource that exists only in the browser has nothing to show in the prerender, so the first paint differs from what follows it.
