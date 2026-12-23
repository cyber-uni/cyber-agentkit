---
"cyber-agentkit": minor
---

`reference create --in` and `reference customize --in` refuse a folder that is in a repository of its own, or a link out of
the project, with the code `in-folder-unread`. Before, they wrote a file there that loading never reads.
