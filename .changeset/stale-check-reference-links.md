---
"cyber-agentkit": patch
---

Make `skill check` and `skill migrate` hash a case's inputs the way `skill test` does: they now follow the files a named reference links, so the stale-case check no longer reports a case stale over a linked file that did not change, and a migration no longer records hashes that the next `skill test` finds changed. The three take the options that resolve a named reference from one function, `runReferenceOptions`.
