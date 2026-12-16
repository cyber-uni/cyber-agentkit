---
"cyber-agentkit": minor
---

`cyber-agentkit instruction find` now says which section it found. Its text output opens with `id path: <full id path>` (as `buddy-agent-harness:delegation`, or `plugin:parent/child` for a nested section) and, when the section's id carries a plugin namespace, `namespace: <plugin>`, then a blank line before the section's text; the owner's own section prints no namespace line. `--format json` adds `idPath`, `sectionId` (the bare id), and `namespace` (`null` for the owner's own section). A short address such as `delegation` therefore tells a tool which plugin claims the section and gives it the full id path to use in a later call.
