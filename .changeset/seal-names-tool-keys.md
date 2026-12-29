---
"cyber-agentkit": minor
---

A statement's `seal` can name the tool keys it covers, such as `seal: 4a857fc7 sdd.grade`. `instruction seal` takes them with `--cover`, and `instruction check` reports a changed, removed, or dropped key as a broken seal. A seal that names no key keeps its value. The library takes `cover` as a tool id and a key apart, and answers `sealedKeys` on the statement. An older version reports a seal that names keys as broken.
