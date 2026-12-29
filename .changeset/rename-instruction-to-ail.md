---
'cyber-agentkit': minor
---

The `instruction` skill is renamed to `ail`. `ail` also loads before an agent edits agent instructions, such as an
`AGENTS.md`, a skill, or a guide, and another skill or plugin can call it by name with an operation, a file, and an
address. `instruction` still works by name and hands the request to `ail`; it is removed in the next major release.
The `cyber-agentkit instruction` commands keep their names.
