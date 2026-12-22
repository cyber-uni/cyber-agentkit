---
'cyber-agentkit': patch
---

`instruction check` warns (`unreadable-annotation`) about an `ail` comment with nothing in it that can be read, such as `<!-- ail a.b.c: x -->` or `<!-- ail id -->`. Such a comment was skipped without a word.
