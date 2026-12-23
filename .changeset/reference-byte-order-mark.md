---
"cyber-agentkit": patch
---

A reference file that starts with a byte order mark, as some Windows editors save it, is now read like any other. Before,
its front matter or first heading was ignored with no warning, and `reference customize` added a second front matter block.
