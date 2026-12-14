---
'cyber-agentkit': patch
---

`skill test` now marks a case stale when a file that a named reference links, or a reference that it loads by name, changes. Before, only the reference's own text counted. The walk resolves a relative link against the reference's own folder and continues through what each file links and loads, for a reference that does not opt in to the instruction language.
