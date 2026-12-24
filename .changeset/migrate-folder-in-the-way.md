---
"cyber-agentkit": patch
---

`reference migrate --write` no longer stops with a file system error when it renames a reference kept as a folder and the new name is already a folder that holds files, or a file. The plan shows that rename as one to do by hand, says why, and `--write` migrates the rest.
