# Rendering

Pages are prerendered, and nothing waits that does not have to.

## Constraints

- Applications are prerendered to static HTML and hydrated in the browser. No server renders per request, and none is planned.
- Some [resources](./ownership.md) exist only in the browser: storage, devices, workers.

## Problems

- A resource that is available at once, forced through an asynchronous path, makes the UI blink.
- Carrying resolved values from the prerender to the browser requires them to be serializable. Many are not, and the browser can derive them anyway.

## Goals

- A resource that is available at once is used at once.
- The prerender and the browser each derive their resources and agree. Disagreement is a defect found in development.
