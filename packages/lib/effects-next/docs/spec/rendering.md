# Rendering

How [resources](./resources.md) behave across the prerender and the browser, under the [rendering constraints](../motivation/rendering.md).

## Immediacy

- A resource whose production finishes immediately is available immediately. It is never deferred.
- Such a resource can be read during render, in the prerender and the browser alike.

## Waiting

- A component reading a resource that is not ready reads a placeholder. Its [consumer](../motivation/consumers.md) supplies the placeholder.
- The consumer can tell the placeholder from the produced value.
- The produced value replaces the placeholder in place. The view that waited is the view that shows it.
- Handing the wait to an enclosing boundary, which shows a fallback of its own, is something a consumer opts into.

## Prerender

- Only immediate resources are produced during the prerender. Anything else waits for the browser.
- No resource value is carried from the prerender to the browser.
- The browser produces its own resources from the same definitions.
- A structure that differs between the two is reported in development.

## Browser-only resources

- A resource that exists only in the browser is not produced during the prerender.
- The prerender and hydration both show its placeholder, so they agree.
- The resource is produced once the browser has hydrated.
