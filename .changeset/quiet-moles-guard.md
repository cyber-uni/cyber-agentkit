---
'cyber-agentkit': minor
---

On Claude Code and GitHub Copilot CLI, the plugin now refuses an agent's first direct edit of a file that opts in to the instruction language, once per session and per subagent, until the agent has loaded the `ail` skill.
