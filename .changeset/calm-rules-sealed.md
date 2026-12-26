---
'cyber-agentkit': minor
---

`instruction seal` now seals a statement (a list item or paragraph with a bold ID) in any state, and `sealInstructionStatement` does the same in the library. A statement's seal uses the same `seal` key and covers its state and words, so `instruction check` reports `broken-seal` when either changes. On an approved, decided, or accepted statement it says the owner confirmed the text; on any other it records the text as last written and confirms nothing. Section seals are unchanged.

A `seal` written by hand on a statement was read as `unplaced-key` before. It is now checked.
