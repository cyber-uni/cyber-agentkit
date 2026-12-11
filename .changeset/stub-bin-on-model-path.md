---
"cyber-agentkit": patch
---

`skill test` puts the run's `.skill-test/bin/` first on `PATH` inside the model's own Bash tool too, not only for the setup, the script checks and the process environment, so a command stub the setup writes there is found when the model runs it (#602).
