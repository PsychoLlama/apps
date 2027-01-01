What's particular to `@app/icon-editor`. The shared layout is in
`packages/app/AGENTS.md`.

# Features

- Dependencies: workspace depends on catalog, picker, editor, export, and
  local-file; local-file on editor; export on editor and catalog; editor on picker and catalog; picker on
  catalog.
- `workspace/` owns the page and the lifetime of its stores. They're held
  there and not at the app root, so each visit starts from the URL.
