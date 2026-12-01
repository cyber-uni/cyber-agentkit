---
'cyber-agentkit': minor
---

A plugin can take over a reference name another plugin shipped: list `<old plugin>/<name>` in the receiving file's `aliases`. `load <old plugin>/<name>` then resolves the new plugin's document with a `reference-renamed` warning naming the new pin, a stale `extends` step points to `reference migrate`, and `migrate` rewrites `extends: [<old plugin>]` to the new plugin for the moved name.
