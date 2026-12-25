---
'cyber-agentkit': minor
---

`instruction trace`, `rename`, `delete`, `move`, `split`, and `merge` now follow ids cited in the `from` key, and in each key named with the new, repeatable `--cites <key>` option, such as `--cites sdd.from`. Before, a rename left `from: #R4` stale. `delete` is now refused while a `from` item still names the id. `trace` also lists the uses whose address goes through the id, marked `through`.
