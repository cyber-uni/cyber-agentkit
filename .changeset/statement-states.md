---
"cyber-agentkit": minor
---

The agent instruction language records how settled each statement is, and every section has a visible id.

**New**

- State marks (`approved`, `decided`, `accepted`, `tentative`, `derived`, `borrowed`, `assumed`) on a section or a statement with a bold ID, with `from` and `seal` records. `instruction check` enforces them.
- `instruction state`, which reads a state and its `from`, and `instruction seal`, which writes a `seal` with `--yes`.
- The `init-cyber-agentkit` skill adds the line that explains the marks to your `AGENTS.md`.
- A change of state alone leaves a passing eval result current.

**Breaking: the annotation key `id` is no longer read.**

- Run `instruction format` on each opted-in file. It drops ids that match the heading, turns `id: plugin:name` into `plugin: plugin:name`, and rewrites references in the same file.
- References from other files to a dropped id are not rewritten. `instruction format` warns with the old and new address, and `instruction check` fails on each reference that no longer resolves.
- A section is named by its heading anchor or a bold ID in the heading, so an id path now includes every heading above it.
- An anchor alone does not narrow an eval case. To narrow one, give the section a bold ID, or name it in a `depends`, from the same file or another.
- Eval results recorded for skills that used `id` go out of date once.
