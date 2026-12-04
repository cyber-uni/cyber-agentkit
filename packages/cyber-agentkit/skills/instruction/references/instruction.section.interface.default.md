---
description: What a plugin contributes to have a section offered for a user's AGENTS.md (or another always-loaded instruction file) by /instruction amend - the heading, the wording, and the wordings it retired.
tags: [instruction, agents-md, amend]
interface:
  cardinality: many
  version: 1
  frontmatter:
    - {key: heading, type: string}
  sections:
    - {heading: Wording, required: true, holds: The text to write under the heading, as the plugin offers it now.}
    - {heading: History, holds: The wordings the plugin retired, newest first, as entries headed "Superseded <date> - <reason>" with each wording in a fence.}
---

## Receives

`/instruction amend` finds every implementation, `instruction.section.<key>`, and offers each one the user's file does
not carry, or carries in an older wording.

## Produces

- `heading`: the section's heading text in the target file, such as `Dogfooding`.
- `file`: optional. The file to amend, relative to the repository root. `AGENTS.md` when the key is left out.
- `Wording`: the section's body. It does not repeat the heading.
- `History`: needed only after the wording changed once, so an older copy in a file is recognised as outdated, not
  taken for the owner's own text.

Name an implementation after the plugin that owns it: `instruction.section.<plugin>-<topic>`. Write new wordings that
only add sentences after the old ones: such a revision merges with the owner's edits without collision.
