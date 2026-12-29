---
"cyber-agentkit": patch
---

An empty `<!-- ail -->` comment is now used. `instruction seal`, `instruction annotate`, and the library's setters write their key into it instead of adding a second comment. `instruction check` warns `multiple-comments` when a block has an empty comment beside another, and `instruction format` merges the two. A comment that is alone on its block stays as written.
