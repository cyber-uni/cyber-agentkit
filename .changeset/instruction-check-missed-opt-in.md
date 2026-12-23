---
"cyber-agentkit": minor
---

`instruction check` warns when a file has `ail` comments but does not opt in, as when its opt-in comment is misspelled, and
fails on it with `--strict`. Before, such a file was not checked and nothing said so.
