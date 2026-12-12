# Rendering

Pages are prerendered, and the browser derives what the prerender derived.

## Constraints

- Applications are prerendered to static HTML and hydrated in the browser. No server renders per request, and none is planned.
- Some [resources](./ownership.md) exist only in the browser: storage, workers, platform handles.

## Problems

- In Solid 1, waiting on a resource during render meant serializing its value into the page for the browser to pick up. Whether Solid 2 still works this way has not been checked.
- Many values are not serializable, and the browser can derive them anyway. The serialization is overhead with nothing to show for it.

## Goals

- A resource that is available at once is used at once.
- The prerender and the browser each derive their resources and agree. Disagreement is a defect found in development.
