---
'cyber-agentkit': patch
---

`skill check` no longer reads a link quoted in an inline code span as a real link, so SHP-2 stops failing on an example such as `[default](references/<name>.default.md)`.
