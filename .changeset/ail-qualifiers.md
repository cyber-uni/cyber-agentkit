---
"cyber-agentkit": minor
---

A tool can put its own values beside a statement's state, as in `**R1** (decided, beta, must)`. A file declares what each slot holds with `metadata.ail.qualifiers`, such as `sdd.grade, sdd.class`. The library gives each value by name, and `instruction state` prints them. A statement's seal covers each qualifier under its slot's name, so changing a value or swapping the names breaks it, while reordering names and values together does not. A statement without qualifiers keeps its seal. Changing a qualifier makes no passing eval case stale. A section's state takes none.

`instruction check` now fails words in the parentheses of a state, such as `**R1** (decided, see below)`, when the file declares no slot for them. Before, they were read as ordinary text.
