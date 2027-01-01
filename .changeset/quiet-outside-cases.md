---
"cyber-agentkit": patch
---

Stop reporting an eval case marked `effects: outside` as stale. `skill test` never runs such a case, so `skill check` (VER-18) no longer warns about it, `skill test` and its estimate no longer count it as stale, and `skill structure` leaves it out of the cases an edit makes stale. The test still names it as skipped.
