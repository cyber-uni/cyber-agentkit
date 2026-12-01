---
"cyber-agentkit": minor
---

`skill test` lets an outcome case ask for the harness's subagent tool with `subagents: true` in `evals.yaml`, so a skill that hands a step to a fresh subagent, such as a cold review, is tested as it runs in real use. Both arms of the case get the tool. The name comes from the harness's definition (`Agent` on Claude Code); Codex runs have it by default, and a harness whose definition does not say how to give one runs the case without it, with a `subagents-unavailable:` warning.
