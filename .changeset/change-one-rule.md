---
'cyber-agentkit': minor
---

Change one rule of a guide a plugin ships, and keep the author's later changes to the others. When the guide and your file
both opt in to the agent instruction language and the guide labels its rules, such as `**R3**`, write only that rule under
the same heading. A new label adds a rule, and `<!-- ail remove: #R2 -->` under the heading drops one.

- `<!-- ail over: 451ae26a -->` records which text you replaced. `reference load` and `reference check` warn when the author
  changes it. `reference check` gives the value to add, and `reference customize` writes it for you.
- `ail.extends` lists the files yours is laid over, in order. An item can take one section, or say how it applies, such as
  `[combine, house]`. The older `extends` line keeps working.
- `reference load --trace` shows which file each labelled rule came from, and which were removed.
- `instruction rename`, `move`, `split`, and `merge` update the files laid over the one you change when you name them with
  `--also`, and fail with `broken-override` when one cannot follow. `trace` lists what they say of a rule, and `delete` is
  refused while one still uses it.
- `instruction check` fails on an `extends` that names a file twice or holds an item it cannot read.

A file that has not opted in still merges by section. When both files had already opted in and label their rules, a section
that left some of the author's rules out now gets them back: add `<!-- merge: replace -->` under its heading to keep
replacing the whole section.
