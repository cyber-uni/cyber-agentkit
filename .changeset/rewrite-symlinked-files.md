---
"cyber-agentkit": patch
---

`instruction rename`, `delete`, `move`, `split`, `merge`, and `trace` now treat a symlink and the file it points to as one file. Naming both no longer writes the file twice, which could undo the change to the id and keep the changed references. A reference that reaches the file through a symlink is now found and updated, with its path as written. In the library, the functions behind these commands take an optional last argument, `realPath`, that tells which paths name one file.
