What's particular to `@app/main`. The shared layout is in
`packages/app/AGENTS.md`.

# Features

- Features don't import each other.
- `launcher/` lists the suite's apps. Add an entry once its target is live.

# Routes

- `/logs` and `/scratchpad` mount pages from `@kit/logs` and
  `@kit/scratchpad`. Change them there.
