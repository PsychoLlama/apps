What's particular to `@app/beam`. The shared layout is in
`packages/app/AGENTS.md`.

# Device worker

- `device-worker/` is everything that runs on the device's thread: the
  entry, its RPC, the engine, and the store's migration.
- Pages reach it through `features/device/connection.ts` and nothing else.

# Features

- Dependencies: group-settings depends on feed, groups, and device; feed on
  groups, invite, and device; groups and invite on device. `layout/`
  depends on device.
- The device announces what it holds (`$groupsChanged`, `$feedChanged`,
  `$membersChanged`) and never writes another feature's store. A feature
  that keeps some of it follows with an extension.
