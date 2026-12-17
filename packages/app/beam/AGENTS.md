Layout for `@app/beam`. Organized by feature, under the same rules as
`packages/app/qr-kit/AGENTS.md`. Read that first. Where either disagrees
with `packages/app/AGENTS.md`, they win. This file is what's particular to
Beam.

# Device worker

- `device-worker/` is everything that runs on the device's thread: the
  entry, its RPC, the engine, and the store's migration.
- Pages reach it through `features/device/connection.ts` and nothing else.

# Features

- Dependencies between features go one direction only. Today: group-settings
  depends on feed, groups, and device; feed on groups, invite, and device;
  groups and invite on device. `layout/` depends on device.
- The device announces what it holds (`$groupsChanged`, `$feedChanged`,
  `$membersChanged`) and never writes another feature's store. A feature
  that keeps some of it follows with an extension, held at the app root by
  its `*-session.tsx`.
