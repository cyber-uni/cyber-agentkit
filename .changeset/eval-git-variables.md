---
'cyber-agentkit': patch
---

A skill eval no longer passes your git variables, such as `GIT_CONFIG_GLOBAL` or `GIT_DIR`, to a case's setup script or to the agent under test. Their `git config --global` uses the run's own home.

This also changes runs for people who set none of those variables. The git the eval runs itself, to build each case's repository, no longer reads your global git config: your global ignore file, `core.autocrlf`, commit hooks, `init.templateDir`, and filters no longer shape that repository. Each case's repository now starts on `main`, whatever `init.defaultBranch` says.
