---
'cyber-agentkit': minor
---

A rename keeps a valid seal valid. When `instruction rename` rewrites words that a section's or a statement's seal
covers, it writes the seal again and names it, in the answer (`resealed`) and in the output. A seal that was already
broken stays broken. `move`, `split`, and `merge` do the same for the mentions they rewrite, and `move` also for the
heading levels it changes. Words that a command adds to or takes out of a sealed section still break its seal.
