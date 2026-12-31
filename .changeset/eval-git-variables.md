---
'cyber-agentkit': patch
---

A skill eval no longer passes your git variables, such as `GIT_CONFIG_GLOBAL` or `GIT_DIR`, to a case's setup script or to the agent under test. Their `git config --global` uses the run's own home.
