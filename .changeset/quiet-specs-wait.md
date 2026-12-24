---
"cyber-agentkit": patch
---

`skill check` now warns (SHP-11) about a Markdown file at a skill's root only when following links from `SKILL.md`, through each file they lead to, reaches it. A change or verdict record that nothing links no longer warns.

A skill's own spec, `<skill-name>.spec.md`, now warns when it is linked: it is about the skill's design, not its run time, so an agent that loads it spends tokens on nothing it needs. Remove the link.
