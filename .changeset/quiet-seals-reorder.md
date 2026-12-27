---
'cyber-agentkit': patch
---

`instruction format` no longer refuses a file whose comment writes `from` before `seal`, which is the order `instruction seal --from` writes. It reorders the comment.
