---
"cyber-agentkit": patch
---

Rename, move, split, and merge keep every `depends` edge that goes through the changed section, such as `#api/references` when `api` is renamed. They used to report success and leave such an edge pointing at nothing. They also change the section the address names when another has the same id, stop when an edge would become ambiguous, and keep each file's line endings.

A section moved to the file root is no longer placed inside the last section, and a section can be split at a heading that already has the new id.
