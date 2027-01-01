---
'cyber-agentkit': patch
---

Reading references no longer runs a command that a repository's own Git configuration names as its file watcher (`core.fsmonitor`), so it is safe in a repository you have not vouched for.
