---
'cyber-agentkit': patch
---

The plugin no longer ships the hook that refused an agent's first direct edit of a file that opts in to the instruction language. The `ail` skill's description and the `AGENTS.md` line that `init-cyber-agentkit` offers are what make an agent load it. This also ends the Node process on each prompt and edit, and the question Codex may ask about trusting the hook.
