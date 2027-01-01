---
"cyber-agentkit": minor
---

Warn in `skill check` when a skill's script names a path that holds on one machine only, such as `/home/<user>`, `/Users/<user>`, `/mnt/c`, or `C:\Windows` (`POR-1`). A skill with no such path is reported as before.
