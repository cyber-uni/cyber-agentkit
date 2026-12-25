---
'cyber-agentkit': patch
---

`skill test` no longer runs a baseline again for a change to a plugin file its recorded run never opened, such as a built file, a shared reference, a design spec, or a glossary, or to a build-only field of `plugin.json`. A fresh clone with the plugin not built reuses it too. Hooks, agents, commands, servers, `bin/`, and what the manifest's component fields name always count, and every file counts when what a run opened cannot be told. `baseline rerun:` now names the file that changed. A baseline recorded by an earlier version is reused only while the plugin as a whole is unchanged.
