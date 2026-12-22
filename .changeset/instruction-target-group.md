---
"cyber-agentkit": minor
---

A `depends` target can name several ids of one file as a group, `spec.md#{R1, R4}`, with ranges of Identifiers, `spec.md#{R1..R4, UC2}`. Each id is an edge of its own that resolves by itself and carries the `group` it is written in. Rename, move, split, and merge rewrite an address inside a group, and stop at an id that only a range takes in.

A comma inside braces no longer separates items, for any annotation key.
