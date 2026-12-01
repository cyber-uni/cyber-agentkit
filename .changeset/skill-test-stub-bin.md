---
"cyber-agentkit": minor
---

`skill test` puts a `.skill-test/bin/` folder in each run's folder first on `PATH`, for the case's setup script, the run, and its `script` checks. A setup that writes an executable there stubs a command the skill calls, such as a `gh` that logs its arguments, so a check can decide the call with the network closed. `.skill-test/` stays out of `git status`. `--backend plugin-eval` does not add the folder.
