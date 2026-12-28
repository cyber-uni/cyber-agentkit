---
"cyber-agentkit": patch
---

`reference load` and `reference check` now warn `unknown-version` when a guide declares an instruction language version they do not know, such as `1.0` or `2.0`. The warning names the file, the version, and what to write. The guide is still loaded, and `check` does not fail on it.
