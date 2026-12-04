---
"cyber-agentkit": minor
---

`/instruction amend` amends a user's `AGENTS.md` with sections plugins contribute. A plugin ships a section as an implementation of the new `instruction.section` interface (`instruction.section.<plugin>-<topic>`, with a `heading`, a `Wording`, and an optional `History`). The command reports each section as missing, present, or outdated, using `prose-update` to keep the owner's edits, offers each missing or outdated section one at a time, and writes only what the user approves.
