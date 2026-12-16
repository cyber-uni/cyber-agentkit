---
"cyber-agentkit": minor
---

Check the structure of a skill that opts in to the instruction language. When a skill's `SKILL.md`, or a file under its `references/`, opts in, `cyber-agentkit skill check` adds an `instruction-language` aspect with checks of its own, all critical: INL-1 (the file parses into a model that fits the published schema, and its ids are names), INL-2 (a section id used twice under one parent, or a criterion id twice in a file), INL-3 (an edge whose address matches more than one section), INL-4 (an edge that names nothing), INL-5 (a `SKILL.md` that routes to command files has a section with the id `commands`), and INL-6 (a `SKILL.md` of a skill with an eval suite has a section with the id `done-when`). A skill that does not opt in gets exactly the checks it had.
