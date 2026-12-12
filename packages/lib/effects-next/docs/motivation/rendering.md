# Rendering

Pages are prerendered, and the browser derives what the prerender derived.

## Constraints

- Applications are prerendered to static HTML and hydrated in the browser. No server renders per request, and none is planned.
- Some [resources](./ownership.md) exist only in the browser: storage, workers, platform handles.
- Solid serializes whatever a render waits on into the page, for the browser to pick up. A value that cannot be serialized fails the whole prerender.

## Problems

- Many values are not serializable, and the browser can derive them anyway. The serialization is overhead with nothing to show for it.
- A view that waits usually has the same structure as the view that is ready. A separate fallback writes that structure twice.
- A fallback boundary takes over everything beneath it. One late read far down blanks a region that had nothing to do with it.

## Goals

- A resource that is available at once is used at once.
- The prerender and the browser each derive their resources and agree. Disagreement is a defect found in development.
- A view expresses its own waiting, in place. A separate fallback is the exception, chosen where it earns its keep.
