---
"cyber-agentkit": patch
---

`skill test` counts a trigger case typed as the skill's slash command (`/<skill>` or `/<plugin>:<skill>`) as fired
when Claude Code expanded it. Claude Code expands a slash command into the prompt with no `Skill` tool call, so such a
case was always `not fired`. The promptfoo backend reads the expansion from the run's session transcript, and the
`claude plugin eval` backend from the commands its trace lists. A plain-language trigger case is still graded by the
`Skill` call alone. On a harness that keeps no record of a slash command it expands, such as Codex, `skill test` warns
which trigger cases are typed as one.
