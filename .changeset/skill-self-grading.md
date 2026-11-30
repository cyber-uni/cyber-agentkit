---
'cyber-agentkit': minor
---

Stop `skill test` and `skill check` from letting a model grade its own work silently. `skill test` warns
`same-family-judge:` when the judge is of the same model family as the runs, such as `sonnet` judging `sonnet` on
Claude Code. The `skill` skill now says that a failed case never moves its runs or judge to a stronger model: a rerun on
a stronger tier is a diagnosis the author asks for, reported as its own result. When the session wrote or edited a
skill, `check` hands its `read` checks to a fresh subagent and names the model that decided them. A subagent that writes
a skill moves up one tier (`low`, `mid`, `top`) only after two drafts fail `check`.
