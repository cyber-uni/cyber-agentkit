---
"cyber-agentkit": patch
---

`skill test` keeps the modification times of the plugin copy each run loads. The copy is a git checkout, so the stale-build guard compared its `src/` and `dist/`, found the source newer in copy order, and made every `skill check` and `skill test` inside a run print nothing and exit 1. A skill under test that runs them, such as `skill` itself, now gets their output.

The stale-build guard also skips dot entries, such as the `.claude/` placeholders a run writes into every folder of its plugin copy, which made `src/` look newer again.
