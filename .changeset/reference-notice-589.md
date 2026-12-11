---
'cyber-agentkit': minor
---

Every reference file now carries a `notice` in its frontmatter, saying the file is one tier of a reference and to resolve it with the `reference` skill. `reference defaults`, `create`, and `customize` write it, `load` never prints it, `check` warns `notice-missing` on a file without it, and `migrate` adds it. `skill check` gains SHP-27, a warning for a skill that links a file of a reference it loads, such as `[default](references/<name>.default.md)`, which invites agents to read the file instead of loading the name.
