# Authoring Docs

Terse reference material for experts, in two parts. The [motivation](./motivation/README.md) says what is being solved; the [spec](./spec/README.md) says how. Both are written the same way.

## Shape

- One page per topic.
- A page opens with a one or two sentence headline. Everything else is a section of bullets.
- Bullets are one or two sentences. No paragraphs, tables, or code blocks.
- Never repeat a fact or decision. It lives on one page; other pages link to it.
- Use the docs' own nouns consistently. A noun is introduced on the page that owns it and means the same thing everywhere.

## Conventions

- Say only what is decided. If something is undecided, omit it.
- A `TODO:` bullet is for a problem that will bite, not for an idea. It sits on the page whose decisions depend on it.
- Don't document what an expert reader can infer.
- Less formal than a W3C specification, with the same posture: a reader could disagree with a sentence, not wonder what it meant.
- Link a noun to its owning page the first time a page relies on it.
- A new page is added to the list in its directory's `README.md` with a one-line summary.
- Reversing a decision means editing the bullet that states it and every bullet that follows from it, not appending a correction.
