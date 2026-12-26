---
"cyber-agentkit": minor
---

The instruction model says where its parts are written. Each key has `range`, `valueRange`, and `itemRanges`; a section's
`from`, `seal`, and `plugin` and an entry's `from` have them too (`fromRanges`, `sealRanges`, `pluginRanges`); and each
`depends` edge has the `range` of its target. An edge and a mention now carry `kind`, `edge` or `mention`. A tool's own
front matter keys, `metadata.<tool>.<key>`, are in `keys`.

`range` is no longer what tells a mention from an edge: read `kind`. TypeScript code that builds an `InstructionEdge`
itself must now give it a `kind`.
